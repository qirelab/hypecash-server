import { Injectable } from '@nestjs/common';
import * as passport from 'passport';
import * as SteamStrategy from 'passport-steam';
import { ConfigService } from '@nestjs/config';
import { admin } from '../auth/firebase-admin.module';
import { SteamProfileResult } from './types/steam.type';
import { UserRecord } from 'firebase-admin/auth';

@Injectable()
export class SteamService {
  constructor(
    private readonly configService: ConfigService,
  ) { }

  setupSteamStrategy() {
    passport.use(new SteamStrategy({
      returnURL: `${this.configService.get<string>('SERVER_DEFAULT_URI')}/auth/steam/callback`,
      realm: this.configService.get<string>('SERVER_REALM'),
      apiKey: this.configService.get<string>('STEAM_API_KEY'),
    }, async (identifier, profile, done) => {
      try {
        const user = await this.handleSteamLogin(profile);
        return done(null, user);
      } catch (error) {
        return done(error, false);
      }
    }));
  }

  private async handleSteamLogin(profile: SteamProfileResult): Promise<UserRecord> {
    const { id: steamId, displayName, photos, _json: steamData } = profile;
    const serverRealm = this.configService.get<string>('SERVER_REALM') ?? 'http://localhost:4000';
    const defaultAvatar = photos[2]?.value || `${serverRealm}/public/images/steam-default.jpg`;
  
    const profileQuery = admin.database()
      .ref("profiles")
      .orderByChild("steam/steamid")
      .equalTo(steamId.toString());
    const firebaseProfiles = (await profileQuery.once("value")).val();
  
    let existingUserId: string;
    if (firebaseProfiles && Object.keys(firebaseProfiles).length > 0) {
      existingUserId = Object.keys(firebaseProfiles)[0];
    }
    let firebaseUser = existingUserId && await admin.auth().getUser(existingUserId);
  
    if (!firebaseUser) {
      firebaseUser = await admin.auth().createUser({
        emailVerified: false,
        email: `${steamId}@steam.com`,
        displayName,
        photoURL: defaultAvatar,
        disabled: false
      });
    } else {
      firebaseUser = await admin.auth().updateUser(existingUserId, {
        displayName,
        photoURL: defaultAvatar,
      });
    }

    await admin.database().ref(`profiles/${firebaseUser.uid}`).update({
      displayName,
      photoURL: defaultAvatar,
      steam: steamData,
    });
  
    return firebaseUser;
  }  
}
