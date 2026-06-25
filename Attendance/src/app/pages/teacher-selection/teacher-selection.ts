import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { StudentService } from '../../services/APIs/student.service';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-teacher-selection',
  imports: [FormsModule, RouterLink],
  templateUrl: './teacher-selection.html',
})
export class TeacherSelection {
  private studentService = inject(StudentService);
  private toastService = inject(ToastService);
  private router = inject(Router);

  departments = signal<any[]>([]);
  classes = signal<any[]>([]);

  selectedDept = signal<number | null>(null);
  selectedClass = signal<number | null>(null);
  selectedHour = signal<number | null>(1);
  selectedDate = signal<string>(new Date().toISOString().split('T')[0]);

  ngOnInit() {
    this.loadMeta();
  }

  loadMeta() {
    this.studentService.getMeta().subscribe((res: any) => {
      this.departments.set(res.departments);
      this.classes.set(res.classes);
      this.selectedDept.set(res.departments[0].dept_id);
      this.selectedClass.set(res.classes[0].class_id);
    });
  }

  proceed() {
    if (!this.selectedDept() || !this.selectedClass() || !this.selectedHour()) {
      this.toastService.error('Incomplete Selection', 'Please select all fields before proceeding.');
      return;
    }

    this.router.navigate(['/teacher/attendance'], {
      state: {
        dept_id: this.selectedDept(),
        class_id: this.selectedClass(),
        hour_id: this.selectedHour(),
        attendance_date: this.selectedDate(),
      },
    });
  }

}
