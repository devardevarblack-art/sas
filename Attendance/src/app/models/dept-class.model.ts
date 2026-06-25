import { FormControl } from "@angular/forms";

export type dept_id = 1|2|3|4|5|6|7|8|9|10|11|12|13|14;
export type class_id = 1|2|3;

type dept_name= 'B.A-Tamil'|'B.A-English'|'B.A-Maths'|'B.SC-Physics'|'B.SC-Chemistry'|'B.SC-Computer Science'|'B.B.A'|'B.C.A'|'B.Com'|'M.SC-computer science'|'M.SC-maths'|'M.A-tamil'|'M.A-english'|'M.COM';
type class_name = '1st Year'|'2nd Year'|'3rd Year';

export type DeptClassModel ={
    value:dept_id|class_id,
    label:dept_name|class_name
}
export type ISODateString = `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

export type FilterForm = {
    department: FormControl<dept_id>;
    class: FormControl<class_id>;
    fromDate: FormControl<ISODateString>;
    toDate: FormControl<ISODateString>;
}