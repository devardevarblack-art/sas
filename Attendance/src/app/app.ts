import { Component, signal } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { ToastComponent } from './components/toast/toast.component';
import { AuthService } from './services/APIs/auth.service';
import { ToastService } from './services/toast.service';

@Component({
  selector: 'app-root',
  imports: [ RouterModule, ToastComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('student-attendance');

  constructor(
    protected authService: AuthService,
    private router: Router,
    private toastService: ToastService
  ) {}

  handleLogout() {
    const userName = this.authService.getCurrentUserName();
    this.authService.logout();
    this.toastService.success('Logout Successful', `${userName} logged out successfully!`);
    this.router.navigate(['/']);
  }
}
