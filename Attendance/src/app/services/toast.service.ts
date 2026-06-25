import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {

  toastMessages = signal<ToastMessage[]>([]);

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private showToast(type: ToastMessage['type'], title: string, message: string, duration: number = 5000) {
    const toast: ToastMessage = {
      id: this.generateId(),
      type,
      title,
      message,
      duration
    };
    this.toastMessages.update(toasts => [...toasts, toast]);

    setTimeout(()=>{
      this.removeToast(toast.id);
    }, duration);
  }

  private removeToast(id: string) {
    this.toastMessages.update(toasts => toasts.filter(toast => toast.id !== id));
  }

  success(title: string, message: string, duration?: number) {
    this.showToast('success', title, message, duration);
  }

  error(title: string, message: string, duration?: number) {
    this.showToast('error', title, message, duration);
  }

  warning(title: string, message: string, duration?: number) {
    this.showToast('warning', title, message, duration);
  }

  info(title: string, message: string, duration?: number) {
    this.showToast('info', title, message, duration);
  }
}