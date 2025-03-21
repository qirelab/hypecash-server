import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';
import { CashoutWithUser } from '@/modules/cashout/types/cashout.type';

@WebSocketGateway({
  cors: {
    origin: process.env.CLIENT_URI || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
})
export class NotificationsGateway {
  @WebSocketServer()
  server: Server;

  sendCashoutNotification(cashout: CashoutWithUser) {
    this.server.emit('newCashout', cashout);
  }
}
