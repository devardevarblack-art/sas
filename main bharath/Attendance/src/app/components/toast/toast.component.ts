import { Component, OnInit, OnDestroy, computed, inject } from '@angular/core';
import { ToastService, ToastMessage } from '../../services/toast.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container position-fixed bottom-0 end-0 p-3" style="z-index: 1055;">
      @for (toast of toasts(); track toast.id) {
        <div class="toast show" [ngClass]="getToastClass(toast.type)" role="alert" aria-live="assertive" aria-atomic="true">
          <div class="toast-header" [ngClass]="getHeaderClass(toast.type)">
            <i [ngClass]="getIconClass(toast.type)" class="me-2"></i>
            <strong class="me-auto">{{ toast.title }}</strong>
            <small class="text-body-secondary">Just now</small>
            <button type="button" class="btn-close" (click)="removeToast(toast.id)" aria-label="Close"></button>
          </div>
          <div class="toast-body">
            {{ toast.message }}
          </div>
        </div>
      }
    </div>
  `,
})
export class ToastComponent  {
  private toastService = inject(ToastService);
  toasts = computed(() => this.toastService.toastMessages());

  removeToast(id: string) {
    this.toastService.toastMessages.update(toasts => toasts.filter(toast => toast.id !== id));
  }

  getToastClass(type: string): string {
    return `toast-${type}`;
  }

  getHeaderClass(type: string): string {
    return `header-${type}`;
  }

  getIconClass(type: string): string {
    switch (type) {
      case 'success': return 'bi bi-check-circle-fill text-success';
      case 'error': return 'bi bi-x-circle-fill text-danger';
      case 'warning': return 'bi bi-exclamation-triangle-fill text-warning';
      case 'info': return 'bi bi-info-circle-fill text-info';
      default: return 'bi bi-info-circle-fill';
    }
  }
}