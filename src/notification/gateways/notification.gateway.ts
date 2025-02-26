import { CashoutWithUser } from '@/modules/cashout/types/cashout.type';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class NotificationsGateway {
  @WebSocketServer()
  server: Server;

  sendCashoutNotification(cashout: CashoutWithUser) {
    this.server.emit('newCashout', cashout);
  }
}
