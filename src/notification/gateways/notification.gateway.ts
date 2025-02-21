import { CashoutWithUser } from '@/modules/cashout/types/cashout.type';
import { WebSocketGateway, WebSocketServer, OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class NotificationsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  afterInit(server: Server) {
    console.log('WebSocket init');
  }

  handleConnection(client: Socket) {
    console.log(`Клиент подключен: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Клиент отключен: ${client.id}`);
  }

  sendCashoutNotification(cashout: CashoutWithUser) {
    this.server.emit('newCashout', cashout);
  }
}
