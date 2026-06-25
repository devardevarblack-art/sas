import { Component, DestroyRef, inject, signal, OnInit } from '@angular/core';
import { StudentService } from '../../services/APIs/student.service';
import { AuthService } from '../../services/APIs/auth.service';
import { FormGroup, FormControl } from '@angular/forms';
import { StudentReportForm } from '../../models/student.model';
import { ISODateString } from '../../models/dept-class.model';
import { getLastOneMonthRange } from '../../utils/date-util';
import { ToastService } from '../../services/toast.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, debounceTime } from 'rxjs';
import { FormLoader } from '../../components/form-loader/form-loader';
import { FormInputConfig } from '../../models/forms.model';

@Component({
  selector: 'app-student-report',
  imports: [FormLoader],
  templateUrl: './student-report.html',
})
export class StudentReport implements OnInit {
  private service = inject(StudentService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  report = signal<any>({
    total_hours: 0,
    total_present: 0,
    total_absent: 0,
    percentage: '0%',
  });


  reportForm = new FormGroup<StudentReportForm>({
    student_id: new FormControl<number>(this.auth.student()?.student_id),
    from_date: new FormControl<ISODateString>('2025-06-01', { nonNullable: true }),
    to_date: new FormControl<ISODateString>('2026-01-31', { nonNullable: true }),
  });

  reportFormInputConfig: FormInputConfig<StudentReportForm>[] = [
    {
      label: 'From Date',
      placeholder: 'Select from date',
      type: 'date',
      errorMessage: 'From date is required',
      isRequired: true,
      controlName: 'from_date',
      control: this.reportForm.controls.from_date,
    },
    {
      label: 'To Date',
      placeholder: 'Select to date',
      type: 'date',
      errorMessage: 'To date is required',
      isRequired: true,
      controlName: 'to_date',
      control: this.reportForm.controls.to_date,
    },
    {
      label: 'Student ID',
      placeholder: 'Enter Student ID',
      type: 'text',
      errorMessage: 'Student ID is required',
      isRequired: true,
      isReadOnly: true,
      controlName: 'student_id',
      control: this.reportForm.controls.student_id,
    },
  ];

  ngOnInit() {
    this.initiateFormState();
    this.setupFormValueChanges();
  }

  private initiateFormState() {
    const dates = getLastOneMonthRange();
    this.reportForm.setValue({
      student_id: this.auth.student()?.student_id,
      from_date: dates.fromDate as ISODateString,
      to_date: dates.toDate as ISODateString,
    });
  }

  private setupFormValueChanges() {
    this.reportForm.valueChanges
      .pipe(
        debounceTime(500),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.fetchData());
    
    // Initial fetch
    this.fetchData();
  }

  fetchData() {
    this.service
      .studentReport(this.reportForm.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => {
          this.toast.error('Error', 'Failed to fetch student report');
          return of({
            total_hours: 0,
            total_present: 0,
            total_absent: 0,
            percentage: '0%',
          });
        })
      )
      .subscribe(res => this.report.set(res));
  }
}
