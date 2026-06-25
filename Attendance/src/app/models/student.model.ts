import { FormControl } from "@angular/forms";
import { ISODateString } from "./dept-class.model";

export type StudentReportForm = {
  student_id: FormControl<number|null>;
  from_date: FormControl<ISODateString>;
  to_date: FormControl<ISODateString>;
}