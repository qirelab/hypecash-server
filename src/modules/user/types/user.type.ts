export interface UserStatistic {
    earnings: {
        earning: number;
        referral: number;
        last30days: number;
    };
    countUserReffer: number;
    countCompletedOffers: number;
}

export interface User {
    uid: string;
    name: string;
    avatarUrl?: string;
    email: string;
    createdAt: Date;
    prevLoginAt: Date;
    private: boolean;
    signUpCountryCode: string;
    referralLink: string;
    emailVerified: boolean;
    promoEmailsOn: boolean;
}
