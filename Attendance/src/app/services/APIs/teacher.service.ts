import { inject, Injectable } from '@angular/core';
import { BackendService } from '../Supabase/backend.service';
import { Observable, map } from 'rxjs';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

@Injectable({
  providedIn: 'root',
})
export class TeacherService {
  private backendService = inject(BackendService);

  // Fetch all teachers
  fetchAllTeachers(): Observable<any[]> {
    return this.backendService.fetchAllTeachers();
  }

  // Add new teacher
  addTeacher(teacherData: any): Observable<any> {
    return this.backendService.addTeacher(teacherData);
  }

  updateTeacher(payload: any) {
    return this.backendService.updateTeacher(payload);
  }

  // Delete a teacher
  deleteTeacher(payload: { teacher_id: number }): Observable<any> {
    return this.backendService.deleteTeacher(payload);
  }

  getAttendanceReport(payload: any) {
    return this.backendService.getAttendanceReport(payload);
  }

  // Get filtered attendance report by department and classes
  getFilteredAttendanceReport(payload: {
    from_date: string;
    to_date: string;
    dept_id?: number;
    class_id?: number;
  }): Observable<any> {
    return this.backendService.getFilteredAttendanceReport(payload);
  }

  addAttendance(payload: any) {
    return this.backendService.addAttendance(payload);
  }

  fetchStudentsForAttendance(payload: any) {
    return this.backendService.fetchStudentsForAttendance(payload);
  }

  fetchAllStudents() {
    return this.backendService.fetchAllStudents();
  }

  // Get comprehensive attendance backup data for Excel export
  getAttendanceBackupData(): Observable<any> {
    return this.backendService.getAllAttendanceBackupData();
  }

  // Export attendance backup data to Excel
  exportAttendanceBackupToExcel(): Observable<void> {
    return this.getAttendanceBackupData().pipe(
      map((backupData) => {
        this.generateExcelFromBackupData(backupData);
      })
    );
  }

  private generateExcelFromBackupData(backupData: any[]): void {
    // Create a new workbook
    const workbook = XLSX.utils.book_new();

    // Create summary sheet
    this.createSummarySheet(workbook, backupData);

    // Create detailed sheets for each department
    backupData.forEach((dept) => {
      this.createDepartmentSheet(workbook, dept);
    });

    // Create overall statistics sheet
    this.createStatisticsSheet(workbook, backupData);

    // Generate Excel file and trigger download
    const excelBuffer = XLSX.write(workbook, { 
      bookType: 'xlsx', 
      type: 'array' 
    });
    
    const blob = new Blob([excelBuffer], { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' 
    });
    
    const fileName = `Attendance_Backup_${new Date().toISOString().split('T')[0]}.xlsx`;
    saveAs(blob, fileName);
  }

  private createSummarySheet(workbook: any, backupData: any[]): void {
    const summaryData: any[] = [];
    
    // Add headers
    summaryData.push([
      'Department', 'Class', 'Month', 'Student Name', 'Roll Number', 
      'Total Days', 'Present Days', 'Attendance Ratio', 'Last Updated By'
    ]);

    // Add data rows
    backupData.forEach((dept) => {
      dept.classes.forEach((cls: any) => {
        cls.months.forEach((month: any) => {
          month.students.forEach((student: any) => {
            const lastRecord = student.attendance_records[student.attendance_records.length - 1];
            summaryData.push([
              dept.department_name,
              cls.class_name,
              month.month,
              student.student_name,
              student.roll_no,
              student.total_days,
              student.present_days,
              student.attendance_ratio,
              lastRecord?.teacher_name || 'N/A'
            ]);
          });
        });
      });
    });

    const worksheet = XLSX.utils.aoa_to_sheet(summaryData);
    
    // Auto-size columns
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    worksheet['!cols'] = [];
    for (let C = range.s.c; C <= range.e.c; ++C) {
      worksheet['!cols'][C] = { wch: 15 };
    }

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Summary');
  }

  private createDepartmentSheet(workbook: any, dept: any): void {
    const deptData: any[] = [];
    
    // Add department header
    deptData.push([`${dept.department_name} Department - Detailed Attendance`]);
    deptData.push([]); // Empty row

    dept.classes.forEach((cls: any) => {
      // Add class header
      deptData.push([`Class: ${cls.class_name}`]);
      deptData.push([
        'Month', 'Student Name', 'Roll No', 'Date', 'Hour', 
        'Status', 'Teacher', 'Entry Time'
      ]);

      cls.months.forEach((month: any) => {
        month.students.forEach((student: any) => {
          student.attendance_records.forEach((record: any, index: number) => {
            deptData.push([
              index === 0 ? month.month : '', // Show month only for first record
              index === 0 ? student.student_name : '', // Show student name only for first record
              index === 0 ? student.roll_no : '', // Show roll no only for first record
              record.date,
              record.hour,
              record.status,
              record.teacher_name,
              record.entry_time
            ]);
          });
          
          // Add attendance summary for student
          deptData.push([
            '', '', '', 
            `Total: ${student.total_days}`, 
            `Present: ${student.present_days}`, 
            `Ratio: ${student.attendance_ratio}`, 
            '', ''
          ]);
          deptData.push([]); // Empty row
        });
      });
      deptData.push([]); // Empty row between classes
    });

    const worksheet = XLSX.utils.aoa_to_sheet(deptData);
    
    // Auto-size columns
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    worksheet['!cols'] = [];
    for (let C = range.s.c; C <= range.e.c; ++C) {
      worksheet['!cols'][C] = { wch: 15 };
    }

    const sheetName = dept.department_name.replace(/[^a-zA-Z0-9]/g, '').substring(0, 31);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  }

  private createStatisticsSheet(workbook: any, backupData: any[]): void {
    const statsData: any[] = [];
    
    // Add headers
    statsData.push(['Department', 'Class', 'Total Students', 'Average Attendance %']);
    
    // Calculate and add statistics
    backupData.forEach((dept) => {
      dept.classes.forEach((cls: any) => {
        let totalStudents = 0;
        let totalRatio = 0;
        
        cls.months.forEach((month: any) => {
          month.students.forEach((student: any) => {
            totalStudents++;
            totalRatio += parseFloat(student.attendance_ratio.replace('%', ''));
          });
        });
        
        const avgAttendance = totalStudents > 0 ? 
          (totalRatio / totalStudents).toFixed(2) + '%' : '0%';
        
        statsData.push([
          dept.department_name,
          cls.class_name,
          totalStudents,
          avgAttendance
        ]);
      });
    });

    const worksheet = XLSX.utils.aoa_to_sheet(statsData);
    
    // Auto-size columns
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    worksheet['!cols'] = [];
    for (let C = range.s.c; C <= range.e.c; ++C) {
      worksheet['!cols'][C] = { wch: 20 };
    }

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Statistics');
  }
}
