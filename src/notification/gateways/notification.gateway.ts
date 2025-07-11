import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { CashoutWithUser } from '@/modules/cashout/types/cashout.type';

@WebSocketGateway({
  namespace: '/api/v1',
  cors: {
    origin: process.env.CLIENT_URI?.split(',') || ['http://localhost:3000'],
    methods: ['GET', 'POST'],
    credentials: true,
  },
})
export class NotificationsGateway {
  @WebSocketServer()
  server: Server;

  @SubscribeMessage('createRoomUser')
  async handleCreateRoom(client: Socket, uid: string) {
    await client.join(`user-${uid}`);
  }

  @SubscribeMessage('leaveRoomUser')
  async handleLeaveRoom(client: Socket, uid: string) {
    await client.leave(`user-${uid}`);
  }

  sendCashoutNotification(cashout: CashoutWithUser) {
    this.server.emit('newCashout', cashout);
  }

  sendUpdateBalance(uid: string, balance: number) {
    this.server.to(`user-${uid}`).emit('updateBalance', balance);
  }

  sendUpdateTier(uid: string, newTier: number) {
    this.server.to(`user-${uid}`).emit('updateTier', newTier);
  }

  sendUpdateOffer(uid: string, offerId: string) {
    this.server.to(`user-${uid}`).emit('updateOffer', offerId);
  }
}
