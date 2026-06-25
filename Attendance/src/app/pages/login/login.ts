import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/APIs/auth.service';
import { ToastService } from '../../services/toast.service';
import { FormLoader } from "../../components/form-loader/form-loader";
import { loginForm, LoginFormInputConfigs } from '../../forms/login.forms';

@Component({
  selector: 'app-login',
  imports: [ FormLoader],
  templateUrl: './login.html',
})
export class Login implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  private toastService = inject(ToastService);
  

  loginForm = loginForm;
  LoginFormInputConfigs = LoginFormInputConfigs;
  isLoading = signal<boolean>(false);
  isStudent = signal<boolean>(false);

  ngOnInit() {

    this.isStudent.set(this.router.url.includes('student'));
    
    // If already logged in, redirect to appropriate page
    if (this.isStudent() && this.auth.isStudentLoggedIn()) {
      this.router.navigate(['/student-report']);
    } else if (!this.isStudent() && this.auth.isTeacherLoggedIn()) {
      this.router.navigate(['/teacher/select']);
    }
  }

  login() {
    if (this.loginForm.invalid) {
      this.toastService.error('Validation Error', 'Please fill in all required fields');
      return;
    }

    this.isLoading.set(true);

    const payLoad = { 
      username: this.loginForm.controls.username.value!, 
      password: this.loginForm.controls.password.value! 
    };

    const endPoint = this.isStudent() 
      ? this.auth.authenticateStudent(payLoad.username, payLoad.password)
      : this.auth.authenticateTeacher(payLoad.username, payLoad.password);

    endPoint.subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.navigate(res);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.toastService.error('Login Failed', err.error || 'Please enter valid username and password');
      }
    });
  }

  navigate(res: any) {
    const userName = res.student_name || res.teacher_name || 'User';
    
    if (this.isStudent()) {
      this.auth.loginStudent(res);
      this.toastService.success('Login Successful', `Welcome ${userName}! Student login successful.`);
      this.router.navigate(['/student-report']);
    } else {
      this.auth.loginTeacher(res);
      this.toastService.success('Login Successful', `Welcome ${userName}! Teacher login successful.`);
      this.router.navigate(['/teacher/select']);
    }
  }
}
