import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/APIs/auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  
  if (authService.isLoggedIn()) {
    return true;
  }
  
  router.navigate(['/']);
  return false;
};

// Guard specifically for teacher routes
export const teacherGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  
  if (authService.isTeacherLoggedIn()) {
    return true;
  }
  
  router.navigate(['/teacher-login']);
  return false;
};

// Guard specifically for student routes
export const studentGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  
  if (authService.isStudentLoggedIn()) {
    return true;
  }
  
  router.navigate(['/student-login']);
  return false;
};

export const nonAuthGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  
  if (authService.isLoggedIn()) {
    if (authService.isTeacherLoggedIn()) {
      router.navigate(['/teacher/select']);
    } 
    else if (authService.isStudentLoggedIn()) {
      router.navigate(['/student-report']);
    }
    return false;
  }
  
  return true;
};
