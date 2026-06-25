import { Component, input, output, OnInit, OnDestroy } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormControls, FormInputConfig, FormValues } from '../../models/forms.model';

@Component({
  selector: 'app-form-loader',
  imports: [ReactiveFormsModule],
  templateUrl: './form-loader.html',
})
export class FormLoader<T extends FormControls> {


  form = input<FormGroup<T>>();
  inputs = input<FormInputConfig<T>[]>();
  submitButtonName = input<string>('Submit');
  RunTimeError = input<string|undefined>();
  onSubmit = output<FormValues<T>>();


  submit() {
    if (this.form()?.valid) {
      this.onSubmit.emit(this.form()!.value as FormValues<T>);
    }
  }

}
