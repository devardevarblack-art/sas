import { Routes } from '@angular/router';
import { teacherGuard, studentGuard, nonAuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/landing/landing').then((p)=> p.Landing), canActivate: [nonAuthGuard] },
  { path: 'student-login', loadComponent: () => import('./pages/login/login').then((p)=> p.Login), canActivate: [nonAuthGuard] },
  { path: 'teacher-login', loadComponent: () => import('./pages/login/login').then((p)=> p.Login), canActivate: [nonAuthGuard] },
  { path: 'student-report', loadComponent: () => import('./pages/student-report/student-report').then((p)=> p.StudentReport), canActivate: [studentGuard] },
  { path: 'teacher/select', loadComponent: () => import('./pages/teacher-selection/teacher-selection').then((p)=> p.TeacherSelection), canActivate: [teacherGuard] },
  { path: 'teacher/attendance', loadComponent: () => import('./pages/attendance-entry/attendance-entry').then((p)=> p.AttendanceEntry), canActivate: [teacherGuard] },
  { path: 'teacher/students', loadComponent: () => import('./pages/student-manage/student-manage').then((p)=> p.StudentManage), canActivate: [teacherGuard] },
  { path: 'teacher-manage', loadComponent: () => import('./pages/teacher-manage/teacher-manage').then((p)=> p.TeacherManage), canActivate: [teacherGuard] },
  { path: 'overall', loadComponent: () => import('./pages/overall-attendance-component/overall-attendance-component').then((p)=> p.OverallAttendanceComponent), canActivate: [teacherGuard] },
];
