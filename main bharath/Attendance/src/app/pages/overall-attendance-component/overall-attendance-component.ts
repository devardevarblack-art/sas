import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { TeacherService } from '../../services/APIs/teacher.service';
import { FormInputConfig } from '../../models/forms.model';
import { class_id, dept_id, FilterForm, ISODateString } from '../../models/dept-class.model';
import { StudentService } from '../../services/APIs/student.service';
import { switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { getLastOneMonthRange, mapToLabelValue } from '../../utils/date-util';
import { FormLoader } from '../../components/form-loader/form-loader';

@Component({
  selector: 'app-overall-attendance',
  templateUrl: './overall-attendance-component.html',
  imports: [FormsModule, CommonModule, ReactiveFormsModule, FormLoader],
})
export class OverallAttendanceComponent implements OnInit {
  private teacherService = inject(TeacherService);
  private studentService = inject(StudentService);
  private destroyRef = inject(DestroyRef);
  summaryList = signal<any[]>([]);

  rawData: any[] = [];

  filterForm = new FormGroup<FilterForm>({
    department: new FormControl<dept_id>(1, { nonNullable: true }),
    class: new FormControl<class_id>(1, { nonNullable: true }),
    fromDate: new FormControl<ISODateString>(new Date().toISOString() as ISODateString, {
      nonNullable: true,
    }),
    toDate: new FormControl<ISODateString>(new Date().toISOString() as ISODateString, {
      nonNullable: true,
    }),
  });

  filterFormconfigs: FormInputConfig<FilterForm>[] = [
    {
      label: 'From Date',
      placeholder: 'Select from date',
      type: 'date',
      errorMessage: 'From date is required',
      isRequired: true,
      controlName: 'fromDate',
      control: this.filterForm.controls.fromDate,
    },
    {
      label: 'To Date',
      placeholder: 'Select to date',
      type: 'date',
      errorMessage: 'To date is required',
      isRequired: true,
      controlName: 'toDate',
      control: this.filterForm.controls.toDate,
    },
    {
      label: 'Department',
      placeholder: 'Select Department',
      type: 'select',
      errorMessage: 'Department is required',
      isRequired: true,
      controlName: 'department',
      control: this.filterForm.controls.department,
      selectValues: [],
    },
    {
      label: 'Class',
      placeholder: 'Select Class',
      type: 'select',
      errorMessage: 'Class is required',
      isRequired: true,
      controlName: 'class',
      control: this.filterForm.controls.class,
      selectValues: [],
    },
  ];

  ngOnInit() {
    this.initiateFromDateandToDate();
    this.getMeta();
  }

  private getMeta() {
    this.studentService
      .getMeta()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((meta: any) => {

          this.filterFormconfigs.find((f) => f.controlName === 'department')!.selectValues =
            mapToLabelValue(meta.departments, 'dept_id', 'dept_name');
            
          this.filterFormconfigs.find((f) => f.controlName === 'class')!.selectValues =
            mapToLabelValue(meta.classes, 'class_id', 'class_name');

          return this.teacherService.getFilteredAttendanceReport({
            from_date: this.filterForm.controls.fromDate.value!,
            to_date: this.filterForm.controls.toDate.value!,
            dept_id: this.filterForm.controls.department.value!,
            class_id: this.filterForm.controls.class.value!,
          });
        })
      )
      .subscribe({ next: (res) => this.handleResponse(res) });
  }

  prepareSummary(data: any[]) {
    const result: any[] = [];

    data.forEach((dept) => {
      dept.classes.forEach((cls: any) => {
        cls.students.forEach((student: any) => {
          const totalHours = student.attendance.length;
          const presentHours = student.attendance.filter((a: any) => a.status === 'Present').length;

          result.push({
            student_id: student.student_id,
            student_name: student.student_name,
            dept_name: dept.dept_name,
            class_name: cls.class_name,
            total_hours: totalHours,
            present_hours: presentHours,
            attendance_percentage: totalHours ? Math.round((presentHours / totalHours) * 100) : 0,
          });
        });
      });
    });

    this.summaryList.set(result);
  }

  private handleResponse(res: any) {
    this.rawData = res;
    this.prepareSummary(res);
  }

  private initiateFromDateandToDate() {
    const dates = getLastOneMonthRange();
    console.debug(dates);
    this.filterForm.controls.fromDate.setValue(dates.fromDate as ISODateString);
    this.filterForm.controls.toDate.setValue(dates.toDate as ISODateString);
  }

  FilterUserData() {
    this.teacherService
      .getFilteredAttendanceReport({
        from_date: this.filterForm.controls.fromDate.value!,
        to_date: this.filterForm.controls.toDate.value!,
        dept_id: this.filterForm.controls.department.value!,
        class_id: this.filterForm.controls.class.value!,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.handleResponse(res),
      });
  }
}
