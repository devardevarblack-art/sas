import { Injectable, signal } from '@angular/core';
import { BackendService } from '../Supabase/backend.service';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  teacher = signal<any>(null);
  student = signal<any>(null);

  private readonly TEACHER_KEY = 'teacher_session';
  private readonly STUDENT_KEY = 'student_session';

  constructor(private backendService: BackendService) {
    // Load saved sessions on service initialization
    this.loadSavedSessions();
  }

  // Load sessions from localStorage
  private loadSavedSessions() {
    const savedTeacher = localStorage.getItem(this.TEACHER_KEY);
    const savedStudent = localStorage.getItem(this.STUDENT_KEY);

    if (savedTeacher) {
      try {
        this.teacher.set(JSON.parse(savedTeacher));
      } catch (e) {
        localStorage.removeItem(this.TEACHER_KEY);
      }
    }

    if (savedStudent) {
      try {
        this.student.set(JSON.parse(savedStudent));
      } catch (e) {
        localStorage.removeItem(this.STUDENT_KEY);
      }
    }
  }

  // Teacher authentication
  authenticateTeacher(username: string, password: string): Observable<any> {
    return this.backendService.teacherLogin({ username, password });
  }

  // Student authentication
  authenticateStudent(username: string, password: string): Observable<any> {
    return this.backendService.studentLogin({ username, password });
  }

  // Set teacher session (called after successful authentication)
  loginTeacher(data: any) {
    this.teacher.set(data);
    localStorage.setItem(this.TEACHER_KEY, JSON.stringify(data));
    // Clear student session if exists
    this.logoutStudent();
  }

  // Set student session (called after successful authentication)
  loginStudent(data: any) {
    this.student.set(data);
    localStorage.setItem(this.STUDENT_KEY, JSON.stringify(data));
    // Clear teacher session if exists
    this.logoutTeacher();
  }

  // Clear teacher session
  logoutTeacher() {
    this.teacher.set(null);
    localStorage.removeItem(this.TEACHER_KEY);
  }

  // Clear student session
  logoutStudent() {
    this.student.set(null);
    localStorage.removeItem(this.STUDENT_KEY);
  }

  // Clear all sessions
  logout() {
    this.teacher.set(null);
    this.student.set(null);
    localStorage.removeItem(this.TEACHER_KEY);
    localStorage.removeItem(this.STUDENT_KEY);
  }

  // Check if teacher is logged in
  isTeacherLoggedIn() {
    return !!this.teacher();
  }

  // Check if student is logged in
  isStudentLoggedIn() {
    return !!this.student();
  }

  // Check if any user is logged in
  isLoggedIn() {
    return this.isTeacherLoggedIn() || this.isStudentLoggedIn();
  }

  // Get current user type
  getCurrentUserType(): 'teacher' | 'student' | null {
    if (this.isTeacherLoggedIn()) return 'teacher';
    if (this.isStudentLoggedIn()) return 'student';
    return null;
  }

  // Get current teacher
  getCurrentTeacher() {
    return this.teacher();
  }

  // Get current student
  getCurrentStudent() {
    return this.student();
  }

  // Get current user (teacher or student)
  getCurrentUser() {
    return this.teacher() || this.student();
  }

  // Get current user name
  getCurrentUserName() {
    const teacher = this.teacher();
    const student = this.student();
    
    if (teacher) return teacher.teacher_name;
    if (student) return student.student_name;
    return null;
  }
}
