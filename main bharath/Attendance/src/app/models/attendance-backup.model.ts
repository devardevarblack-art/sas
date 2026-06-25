// This file is for testing the API structure
// Sample backup data format that our API will produce:

interface AttendanceBackupData {
  department_id: number;
  department_name: string;
  classes: {
    class_id: number;
    class_name: string;
    months: {
      month: string; // "January 2026"
      students: {
        roll_no: string;
        student_name: string;
        attendance_records: {
          date: string; // "2026-01-10"
          hour: string; // "Hour 1"
          status: 'Present' | 'Absent';
          teacher_name: string;
        }[];
        total_days: number;
        present_days: number;
        attendance_ratio: string; // "85.5%"
      }[];
    }[];
  }[];
}

/*
Excel Structure Generated:

1. Summary Sheet:
   - Department | Class | Month | Student Name | Roll Number | Total Days | Present Days | Attendance Ratio | Last Updated By

2. Department-specific Sheets (one per department):
   - Detailed breakdown with all attendance records grouped by class and month

3. Statistics Sheet:
   - Department | Class | Total Students | Average Attendance %

The API endpoint: /api/attendance/backup
Method: GET
Returns: Complete attendance data formatted for backup purposes

Usage:
- Call teacherService.exportAttendanceBackupToExcel() from any component
- This will download an Excel file with comprehensive attendance data
- File name format: Attendance_Backup_YYYY-MM-DD.xlsx
*/