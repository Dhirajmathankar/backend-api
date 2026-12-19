import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Subject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GroupSocketService {
  private socket!: Socket;
  private groupMsgSubject = new Subject<any>();
  private balanceRefreshSubject = new Subject<any>();

  initSocketConnection() {
    if (!this.socket) {
      this.socket = io('http://localhost:3000'); // बैकएंड URL

      // लाइव ग्रुप मैसेज सुनना
      this.socket.on('new-group-msg', (data: any) => {
        this.groupMsgSubject.next(data);
      });

      // लाइव बैलेंस अपडेट सिग्नल
      this.socket.on('group-balance-refreshed', (data: any) => {
        this.balanceRefreshSubject.next(data);
      });
    }
  }

  joinGroupRoom(groupId: string) {
    if (this.socket) {
      this.socket.emit('join-group-room', groupId);
    }
  }

  get onNewGroupMessage(): Observable<any> {
    return this.groupMsgSubject.asObservable();
  }

  get onBalanceRefresh(): Observable<any> {
    return this.balanceRefreshSubject.asObservable();
  }
}