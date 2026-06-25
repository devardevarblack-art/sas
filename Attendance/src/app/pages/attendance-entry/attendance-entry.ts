import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/APIs/auth.service';
import { FormsModule } from '@angular/forms';
import { TeacherService } from '../../services/APIs/teacher.service';
import { catchError, of } from 'rxjs';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-attendance-entry',
  imports: [FormsModule],
  templateUrl: './attendance-entry.html',
  styleUrl: './attendance-entry.css',
})
export class AttendanceEntry {
  private teacherService = inject(TeacherService);
  private router = inject(Router);
  private auth = inject(AuthService);
  private toastService = inject(ToastService);

  students = signal<any[]>([]);

  dept_id!: number;
  class_id!: number;
  hour_id!: number;
  attendance_date!: string;

  ngOnInit() {
    const nav = history.state;
    this.dept_id = nav.dept_id;
    this.class_id = nav.class_id;
    this.hour_id = nav.hour_id;
    this.attendance_date = nav.attendance_date;

    if (!this.dept_id) {
      this.router.navigate(['/teacher/select']);
      return;
    }

    this.loadStudents();
  }

  loadStudents() {
    this.teacherService
      .fetchStudentsForAttendance({
        dept_id: this.dept_id,
        class_id: this.class_id,
        hour_id: this.hour_id,
        attendance_date: this.attendance_date,
      })
      .subscribe((res: any) => {
        // Convert status → checkbox boolean
        this.students.set(
          res.map((s: any) => ({
            ...s,
            present: s.status === 'P',
          }))
        );
      });
  }

  submitAttendance() {
    const payload = {
      teacher_id: this.auth.teacher()?.teacher_id,
      dept_id: this.dept_id,
      class_id: this.class_id,
      hour_id: this.hour_id,
      attendance_date: this.attendance_date,
      attendance: this.students().map((s) => ({
        student_id: s.student_id,
        status: s.present ? 'P' : 'A',
      })),
    };

    this.teacherService
      .addAttendance(payload)
      .pipe(
        catchError((error) => {
          this.toastService.error('Error', error.error || 'Failed to add attendance.');
          this.router.navigate(['/teacher/select']);
          return of(null);
        })
      )
      .subscribe(() => {
        this.router.navigate(['/teacher/select']);
      });
  }

  markAllAsPresent() {
    const data = this.students();
    data.map((st: any) => (st.present = true));
    this.students.set(data);
  }

  // Export comprehensive attendance backup to Excel
  exportAttendanceBackup() {
    this.toastService.info('Export', 'Generating attendance backup...');
    
    this.teacherService
      .exportAttendanceBackupToExcel()
      .pipe(
        catchError((error) => {
          this.toastService.error('Export Failed', error.error || 'Failed to export attendance backup.');
          return of(null);
        })
      )
      .subscribe(() => {
        this.toastService.success('Export Complete', 'Attendance backup downloaded successfully!');
      });
  }
}
