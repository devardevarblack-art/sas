import { inject, Injectable } from '@angular/core';
import { BackendService } from '../Supabase/backend.service';
import { take } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class StudentService {
  private backendService = inject(BackendService);

  getMeta() {
    return this.backendService.getMeta().pipe(take(1));
  }

  studentReport(payload: any) {
    return this.backendService.studentReport(payload);
  }

  addStudent(payload: any) {
    return this.backendService.addStudent(payload);
  }

  deleteStudent(payload: any) {
    return this.backendService.deleteStudent(payload);
  }

  updateStudent(payload: any) {
    return this.backendService.updateStudent(payload);
  }
}
