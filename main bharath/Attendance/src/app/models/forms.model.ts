import { FormControl } from '@angular/forms';
import { DeptClassModel } from './dept-class.model';

export type FormControls = {
  [key: string]: FormControl<any>;
};

export type FormValues<T extends FormControls> = {
  [k in keyof T]: T[k]['value'];
};

export type ControlName<T extends FormControls> = Extract<keyof T, string>;

export type selectOption = DeptClassModel ;

type BaseFormInputConfig<T extends FormControls> = {
  label: string;
  placeholder: string;
  errorMessage: string;
  isRequired: boolean;
  isReadOnly?: boolean;
  controlName: ControlName<T>;
  control:FormControl<T[keyof T]['value']>;
};

type SelectInputConfig<T extends FormControls> = BaseFormInputConfig<T> & {
  type: 'select';
  selectValues: selectOption[];
};

type NonSelectInputConfig<T extends FormControls> = BaseFormInputConfig<T> & {
  type: 'text' | 'number' | 'date' | 'password';
  selectValues?: never;
};

export type FormInputConfig<T extends FormControls> =
  | SelectInputConfig<T>
  | NonSelectInputConfig<T>;
