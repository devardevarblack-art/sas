import { Component, inject, signal } from '@angular/core';
import { StudentService } from '../../services/APIs/student.service';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { SearchPipe } from "../../pipes/search.pipe";
import { TeacherService } from '../../services/APIs/teacher.service';
import { ToastService } from '../../services/toast.service';


@Component({
  selector: 'app-student-manage',
  imports: [FormsModule, SearchPipe,ReactiveFormsModule],
  templateUrl: './student-manage.html',
})
export class StudentManage {
  private teacherService = inject(TeacherService);
  private studentService = inject(StudentService);
  private fb = inject(FormBuilder);
  private toastService = inject(ToastService);
  
  students = signal<any[]>([]);
  departments = signal<any[]>([]);
  classes = signal<any[]>([]);
  searchText = '';
  filteredStudents = signal<any[]>([]);

  // simple form model
  student_name = '';
  dob = '';
  username = '';
  password = '';
  roll_number = '';
  dept_id!: number;
  class_id!: number;
  editForm!: FormGroup;
  showEditModal = false;


  ngOnInit() {
    this.loadMeta();
    this.loadStudents();
    this.initEditForm();
  }

  loadStudents() {
    this.teacherService.fetchAllStudents().subscribe((res: any) => {
      this.students.set(res);
    });
  }

  loadMeta() {
    this.studentService.getMeta().subscribe((res: any) => {
      console.debug('Meta data', res);
      this.departments.set(res.departments);
      this.classes.set(res.classes);
    });
  }

  addStudent() {
    if (!this.student_name || !this.username || !this.roll_number) {
      return; // Validation is now handled in the service
    }

    this.studentService.addStudent({
      roll_no: parseInt(this.roll_number),
      student_name: this.student_name,
      dob: this.dob,
      username: this.username,
      password: this.password,
      department_id: this.dept_id,
      class_id: this.class_id
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.toastService.success('Student Added', `student ${this.student_name} has been added successfully.`);
          this.resetForm();
          this.loadStudents();
        }
      },
      error: (error) => {
        this.toastService.error('Add student error', error.error || 'Failed to add student.');
      }
    });
  }

  initEditForm() {
    this.editForm = this.fb.group({
      student_id: [''],
      roll_no: ['', Validators.required],
      student_name: ['', Validators.required],
      dob: ['', Validators.required],
      username: ['', Validators.required],
      password: ['', Validators.required],
      dept_id: ['', Validators.required],
      class_id: ['', Validators.required]
    });
  }

  // 🔹 Open Edit Popup
  openEditStudent(student: any) {
    this.showEditModal = true;
    const formattedDob = student.dob
      ? new Date(student.dob).toISOString().substring(0, 10)
      : '';
    this.editForm.patchValue({
      student_id: student.student_id,
      roll_no: student.student_id, // roll_no is the same as student_id
      student_name: student.student_name,
      dob: formattedDob,
      username: student.username,
      password: student.password, 
      dept_id: student.dept_id,
      class_id: student.class_id
    });
  }

  // 🔹 Update Student
  updateStudent() {
    if (this.editForm.invalid) {
      return; // Validation is now handled in the service
    }

    this.studentService.updateStudent(this.editForm.value).subscribe({
      next: (response) => {
        if (response.success) {
          this.showEditModal = false;
          this.loadStudents();
          this.toastService.success('Student Updated', `student  ${this.editForm.value.student_name} details has been updated successfully.`);
        }
        // Toasts are handled in the service
      },
      error: (error) => {
        this.toastService.error('Update student error', error.error || 'Failed to update student.');
      }
    });
  }

  // 🔹 Close Popup
  closeModal() {
    this.showEditModal = false;
  }

  deleteStudent(student_id: number) {
    if (!confirm('Are you sure you want to delete this student?')) return;

    this.studentService.deleteStudent({ student_id }).subscribe({
      next: (response) => {
        if (response.success) {
          this.toastService.info('Student Deleted', `student with ID ${student_id} has been deleted successfully.`);
          this.loadStudents();
        }
        // Toasts are handled in the service
      },
      error: (error) => {
        this.toastService.error('Delete student error', error.error || 'Failed to delete student.');
      }
    });
  }

  resetForm() {
    this.student_name = '';
    this.dob = '';
    this.username = '';
    this.password = '';
    this.roll_number = '';
  }
}
