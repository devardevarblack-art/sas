import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../../environment';
import { Observable, from } from 'rxjs';
import { ToastService } from '../toast.service';
import { HttpErrorResponse } from '@angular/common/http';
import { class_id, dept_id } from '../../models/dept-class.model';

@Injectable({ providedIn: 'root' })
export class BackendService {
  private supabase: SupabaseClient;

  constructor(private toastService: ToastService) {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseKey);
  }

  // Teacher login - matches original SQL structure
  teacherLogin(payload: { username: string; password: string }): Observable<any> {
    return from(this.handleTeacherLogin(payload));
  }

  private async handleTeacherLogin(payload: { username: string; password: string }) {
    const { data, error, status } = await this.supabase
      .from('teacher')
      .select(
        `
        teacher_id,
        teacher_name,
        experience_years,
        username,
        department:department_id (
          department_id,
          department_name
        )
      `
      )
      .eq('username', payload.username)
      .eq('password', payload.password)
      .single();

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'Please enter valid username and password' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Authentication failed' });
    }
    if (error || !data) {
      throw new HttpErrorResponse({ error: 'Please enter valid username and password' });
    }

    // Match original response format
    return {
      teacher_id: data.teacher_id,
      teacher_name: data.teacher_name,
      years_of_experience: data.experience_years,
      dept_name: (data.department as any)?.department_name,
    };
  }

  // Student login - matches original SQL structure
  studentLogin(payload: { username: string; password: string }): Observable<any> {
    return from(this.handleStudentLogin(payload));
  }

  private async handleStudentLogin(payload: { username: string; password: string }) {
    const { data, error, status } = await this.supabase
      .from('student')
      .select(
        `
          roll_no,
          student_name,
          dob,
          department:department_id (
            department_name
          ),
          class:class_id (
            class_name
          )
        `
      )
      .eq('username', payload.username)
      .eq('password', payload.password)
      .single();

    console.debug('Login error:', error);
    if (status === 406) {
      throw new HttpErrorResponse({ error: 'Please enter valid username and password' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'SomeThing went Wrong' });
    }
    if (error || !data) {
      throw new HttpErrorResponse({ error: 'Please enter valid username and password' });
    }

    // Match original response format
    return {
      student_id: data.roll_no,
      student_name: data.student_name,
      dob: data.dob,
      dept_name: (data.department as any)?.department_name,
      class_name: (data.class as any)?.class_name,
    };
  }

  // Get metadata - matches original format
  getMeta(): Observable<any> {
    return from(this.handleGetMeta());
  }

  private async handleGetMeta() {
    const [departmentsResult, classesResult] = await Promise.all([
      this.supabase
        .from('department')
        .select('department_id, department_name')
        .order('department_name'),
      this.supabase.from('class').select('class_id, class_name').order('class_id'),
    ]);

    if (departmentsResult.status === 406) {
      throw new HttpErrorResponse({ error: 'No departments found' });
    }
    if (departmentsResult.status.toString().startsWith('4') || departmentsResult.status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: departmentsResult.error?.message || 'Failed to fetch departments' });
    }
    if (departmentsResult.error) {
      throw new HttpErrorResponse({ error: 'Failed to fetch departments' });
    }

    if (classesResult.status === 406) {
      throw new HttpErrorResponse({ error: 'No classes found' });
    }
    if (classesResult.status.toString().startsWith('4') || classesResult.status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: classesResult.error?.message || 'Failed to fetch classes' });
    }
    if (classesResult.error) {
      throw new HttpErrorResponse({ error: 'Failed to fetch classes' });
    }

    // Transform to match original format
    const departments = departmentsResult.data?.map((dept) => ({
      dept_id: dept.department_id,
      dept_name: dept.department_name,
    }));

    // For classes, we'll get department info separately if needed
    const classes = classesResult.data?.map((cls) => ({
      class_id: cls.class_id,
      class_name: cls.class_name,
      dept_id: 1, // You may need to adjust this based on your schema
      dept_name: '', // This can be filled based on your business logic
    }));

    return {
      departments: departments,
      classes: classes,
    };
  }

  // Add attendance with duplicate check logic
  addAttendance(payload: {
    teacher_id: number;
    class_id: number;
    dept_id: number;
    hour_id: number;
    attendance_date: string;
    attendance: Array<{ student_id: number; status: string }>;
  }): Observable<any> {
    return from(this.handleAddAttendance(payload));
  }

  private async handleAddAttendance(payload: {
    teacher_id: number;
    class_id: number;
    dept_id: number;
    hour_id: number;
    attendance_date: string;
    attendance: Array<{ student_id: number; status: string }>;
  }) {
    // Check if attendance already exists for this class/dept/hour/date
    const { data: existingAttendance, error: checkError, status: checkStatus } = await this.supabase
      .from('attendance')
      .select('attendance_id')
      .eq('class_id', payload.class_id)
      .eq('department_id', payload.dept_id)
      .eq('hour_id', payload.hour_id)
      .eq('attendance_date', payload.attendance_date);

    if (checkStatus.toString().startsWith('4') || checkStatus.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: checkError?.message || 'Failed to check existing attendance' });
    }
    if (checkError) {
      throw new HttpErrorResponse({ error: 'Failed to check existing attendance' });
    }

    if (existingAttendance && existingAttendance.length > 0) {
      throw new HttpErrorResponse({ error: 'Attendance already entered' });
    }

    // Prepare attendance records with normalized status values
    const attendanceRecords = payload.attendance.map((a) => {
      // Normalize status values to match database constraint
      let normalizedStatus = a.status;
      if (a.status === 'P' || a.status === 'Present') {
        normalizedStatus = 'Present';
      } else if (a.status === 'A' || a.status === 'Absent') {
        normalizedStatus = 'Absent';
      } else {
        normalizedStatus = 'Absent'; // Default to Absent for unknown values
      }

      return {
        roll_no: a.student_id,
        teacher_id: payload.teacher_id,
        class_id: payload.class_id,
        department_id: payload.dept_id,
        hour_id: payload.hour_id,
        attendance_date: payload.attendance_date,
        status: normalizedStatus,
      };
    });

    const { error: insertError, status: insertStatus } = await this.supabase
      .from('attendance')
      .insert(attendanceRecords);

    if (insertStatus.toString().startsWith('4') || insertStatus.toString().startsWith('5')) {
      this.toastService.error('Error', 'Failed to save attendance: ' + (insertError?.message || 'Something went wrong'));
      throw new HttpErrorResponse({ error: insertError?.message || 'Failed to save attendance' });
    }
    if (insertError) {
      this.toastService.error('Error', 'Failed to save attendance: ' + insertError.message);
      throw new HttpErrorResponse({ error: insertError.message });
    }

    this.toastService.success('Success', 'Attendance saved successfully');
    return { message: 'Attendance added successfully' };
  }

  // Student report with date range
  studentReport(payload: {
    student_id: number;
    from_date: string;
    to_date: string;
  }): Observable<any> {
    return from(this.handleStudentReport(payload));
  }

  private async handleStudentReport(payload: {
    student_id: number;
    from_date: string;
    to_date: string;
  }) {
    const { data, error, status } = await this.supabase
      .from('attendance')
      .select(
        `
        attendance_date,
        status,
        hour:hour_id (
          hour_name
        ),
        department:department_id (
          department_name
        ),
        class:class_id (
          class_name
        ),
        teacher:teacher_id (
          teacher_name
        )
      `
      )
      .eq('roll_no', payload.student_id)
      .gte('attendance_date', payload.from_date)
      .lte('attendance_date', payload.to_date)
      .order('attendance_date')
      .order('hour_id');

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'No attendance records found' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to fetch attendance report' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: 'Failed to fetch attendance report' });
    }

    // Transform to match original format
    return data?.map((record) => ({
      attendance_date: record.attendance_date,
      hour_name: (record.hour as any)?.hour_name,
      status: record.status,
      dept_name: (record.department as any)?.department_name,
      class_name: (record.class as any)?.class_name,
      teacher_name: (record.teacher as any)?.teacher_name,
    }));
  }

  // Add student with validation
  addStudent(payload: {
    student_name: string;
    dob: string;
    username: string;
    password: string;
    dept_id: number;
    class_id: number;
  }): Observable<any> {
    return from(this.handleAddStudent(payload));
  }

  private async handleAddStudent(payload: any) {
    // Validate required fields
    if (
      !payload.student_name ||
      !payload.username ||
      !payload.password ||
      !payload.department_id ||
      !payload.class_id ||
      !payload.roll_no
    ) {
      this.toastService.error('Validation Error', 'Please fill all required fields');
      throw new HttpErrorResponse({ error: 'Missing required fields' });
    }

    // Check if username already exists
    const { data: existingUser, error: checkError, status: checkStatus } = await this.supabase
      .from('student')
      .select('roll_no')
      .eq('username', payload.username);

    if (checkStatus.toString().startsWith('4') || checkStatus.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: checkError?.message || 'Failed to validate username' });
    }
    if (!checkError && existingUser && existingUser.length > 0) {
      this.toastService.error('Error', 'Student with this username already exists');
      throw new HttpErrorResponse({ error: 'Student with this username already exists' });
    }

    // Check if roll number already exists
    const { data: existingRoll, error: rollCheckError, status: rollStatus } = await this.supabase
      .from('student')
      .select('roll_no')
      .eq('roll_no', payload.roll_no);

    if (rollStatus.toString().startsWith('4') || rollStatus.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: rollCheckError?.message || 'Failed to validate roll number' });
    }
    if (!rollCheckError && existingRoll && existingRoll.length > 0) {
      this.toastService.error('Error', 'Student with this roll number already exists');
      throw new HttpErrorResponse({ error: 'Student with this roll number already exists' });
    }

    // Insert new student
    const { data, error, status } = await this.supabase
      .from('student')
      .insert([
        {
          roll_no: payload.roll_no,
          student_name: payload.student_name,
          dob: payload.dob,
          username: payload.username,
          password: payload.password,
          department_id: payload.department_id,
          class_id: payload.class_id,
        },
      ])
      .select('roll_no')
      .single();

    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      this.toastService.error('Error', 'Failed to add student: ' + (error?.message || 'Something went wrong'));
      throw new HttpErrorResponse({ error: error?.message || 'Failed to add student' });
    }
    if (error) {
      this.toastService.error('Error', 'Failed to add student: ' + error.message);
      throw new HttpErrorResponse({ error: error.message });
    }

    this.toastService.success('Success', 'Student added successfully');
    return {
      success: true,
      message: 'Student added successfully',
      data: { student_id: data.roll_no },
    };
  }

  // Delete student (cascade delete attendance)
  deleteStudent(payload: { student_id: number }): Observable<any> {
    return from(this.handleDeleteStudent(payload));
  }

  private async handleDeleteStudent(payload: { student_id: number }) {
    // Delete attendance records first
    const { error: attendanceError, status: attendanceStatus } = await this.supabase
      .from('attendance')
      .delete()
      .eq('roll_no', payload.student_id);

    if (attendanceStatus.toString().startsWith('4') || attendanceStatus.toString().startsWith('5')) {
      this.toastService.error('Error', 'Failed to delete attendance records: ' + (attendanceError?.message || 'Something went wrong'));
      throw new HttpErrorResponse({ error: attendanceError?.message || 'Failed to delete attendance records' });
    }

    // Delete student
    const { error, status } = await this.supabase
      .from('student')
      .delete()
      .eq('roll_no', payload.student_id);

    if (status === 406) {
      this.toastService.error('Error', 'Student not found');
      throw new HttpErrorResponse({ error: 'Student not found' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      this.toastService.error('Error', 'Failed to delete student: ' + (error?.message || 'Something went wrong'));
      throw new HttpErrorResponse({ error: error?.message || 'Failed to delete student' });
    }
    if (error) {
      this.toastService.error('Error', 'Failed to delete student: ' + error.message);
      throw new HttpErrorResponse({ error: error.message });
    }

    this.toastService.success('Success', 'Student deleted successfully');
    return { success: true, message: 'Student deleted successfully' };
  }

  // Update student with username conflict check
  updateStudent(payload: {
    student_id: number;
    student_name: string;
    dob: string;
    username: string;
    password: string;
    dept_id: number;
    class_id: number;
  }): Observable<any> {
    return from(this.handleUpdateStudent(payload));
  }

  private async handleUpdateStudent(payload: any) {
    if (!payload.student_id && !payload.roll_no) {
      this.toastService.error('Validation Error', 'Student ID or Roll Number is required');
      throw new HttpErrorResponse({ error: 'student_id or roll_no is required' });
    }

    const rollNo = payload.roll_no || payload.student_id;

    // Check username conflict (exclude current student)
    const { data: existingUser, error: checkError, status: checkStatus } = await this.supabase
      .from('student')
      .select('roll_no')
      .eq('username', payload.username)
      .neq('roll_no', rollNo);

    if (checkStatus.toString().startsWith('4') || checkStatus.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: checkError?.message || 'Failed to validate username' });
    }
    if (!checkError && existingUser && existingUser.length > 0) {
      this.toastService.error('Error', 'Another student already uses this username');
      throw new HttpErrorResponse({ error: 'Another student already uses this username' });
    }

    // Update student (note: roll_no cannot be updated, it's the primary key)
    const { error, count, status } = await this.supabase
      .from('student')
      .update({
        student_name: payload.student_name,
        dob: payload.dob,
        username: payload.username,
        password: payload.password,
        department_id: payload.dept_id,
        class_id: payload.class_id,
      })
      .eq('roll_no', rollNo);

    if (status === 406) {
      this.toastService.error('Error', 'Student not found');
      throw new HttpErrorResponse({ error: 'Student not found' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      this.toastService.error('Error', 'Failed to update student: ' + (error?.message || 'Something went wrong'));
      throw new HttpErrorResponse({ error: error?.message || 'Failed to update student' });
    }
    if (error) {
      this.toastService.error('Error', 'Failed to update student: ' + error.message);
      throw new HttpErrorResponse({ error: error.message });
    }

    if (count === 0) {
      this.toastService.error('Error', 'Student not found');
      throw new HttpErrorResponse({ error: 'Student not found' });
    }

    this.toastService.success('Success', 'Student updated successfully');
    return { success: true, message: 'Student updated successfully' };
  }

  // Fetch students for attendance with existing status
  fetchStudentsForAttendance(payload: {
    dept_id: number;
    class_id: number;
    hour_id: number;
    attendance_date: string;
  }): Observable<any> {
    return from(this.handleFetchStudentsForAttendance(payload));
  }

  private async handleFetchStudentsForAttendance(payload: {
    dept_id: number;
    class_id: number;
    hour_id: number;
    attendance_date: string;
  }) {
    // Get all students in the class
    const { data: students, error: studentsError, status: studentsStatus } = await this.supabase
      .from('student')
      .select('roll_no, student_name')
      .eq('department_id', payload.dept_id)
      .eq('class_id', payload.class_id)
      .order('student_name');

    if (studentsStatus === 406) {
      throw new HttpErrorResponse({ error: 'No students found in this class' });
    }
    if (studentsStatus.toString().startsWith('4') || studentsStatus.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: studentsError?.message || 'Failed to fetch students' });
    }
    if (studentsError) {
      throw new HttpErrorResponse({ error: 'Failed to fetch students' });
    }

    // Get existing attendance for these parameters
    const { data: existingAttendance, error: attendanceError, status: attendanceStatus } = await this.supabase
      .from('attendance')
      .select('roll_no, status')
      .eq('hour_id', payload.hour_id)
      .eq('attendance_date', payload.attendance_date)
      .eq('class_id', payload.class_id)
      .eq('department_id', payload.dept_id);

    if (attendanceStatus.toString().startsWith('4') || attendanceStatus.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: attendanceError?.message || 'Failed to fetch attendance records' });
    }
    if (attendanceError) {
      throw new HttpErrorResponse({ error: 'Failed to fetch attendance records' });
    }

    // Create a map for quick lookup
    const attendanceMap = new Map();
    existingAttendance?.forEach((att) => {
      attendanceMap.set(att.roll_no, att.status);
    });

    // Combine students with their attendance status
    return students?.map((student) => ({
      student_id: student.roll_no,
      student_name: student.student_name,
      status: attendanceMap.get(student.roll_no) || 'Absent', // Default to 'Absent' if no record
    }));
  }

  // Fetch all students - matches original format
  fetchAllStudents(): Observable<any> {
    return from(this.handleFetchAllStudents());
  }

  private async handleFetchAllStudents() {
    const { data, error, status } = await this.supabase
      .from('student')
      .select(
        `
        roll_no,
        student_name,
        dob,
        username,
        password,
        department_id,
        class_id,
        department:department_id (
          department_name
        ),
        class:class_id (
          class_name
        )
      `
      )
      .order('student_name');

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'No students found' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to fetch students' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: 'Failed to fetch students' });
    }

    // Transform to match original format
    return data?.map((student) => ({
      student_id: student.roll_no,
      student_name: student.student_name,
      dob: student.dob,
      username: student.username,
      password: student.password,
      dept_id: student.department_id,
      class_id: student.class_id,
      dept_name: (student.department as any)?.department_name,
      class_name: (student.class as any)?.class_name,
    }));
  }

  // Get filtered attendance report with department and class filtering
  getFilteredAttendanceReport(payload: { 
    from_date: string; 
    to_date: string;
    dept_id?: number;
    class_id?: number;
  }): Observable<any> {
    return from(this.handleGetFilteredAttendanceReport(payload));
  }

  private async handleGetFilteredAttendanceReport(payload: { 
    from_date: string; 
    to_date: string;
    dept_id?: number;
    class_id?: number;
  }) {
    let query = this.supabase
      .from('attendance')
      .select(
        `
        attendance_date,
        status,
        student:roll_no (
          roll_no,
          student_name
        ),
        department:department_id (
          department_id,
          department_name
        ),
        class:class_id (
          class_id,
          class_name
        ),
        hour:hour_id (
          hour_name
        )
      `
      )
      .gte('attendance_date', payload.from_date)
      .lte('attendance_date', payload.to_date);

    // Add department filter if provided
    if (payload.dept_id) {
      query = query.eq('department_id', payload.dept_id);
    }

    // Add class filter if provided
    if (payload.class_id) {
      query = query.eq('class_id', payload.class_id);
    }

    const { data, error, status } = await query
      .order('department_id')
      .order('class_id')
      .order('roll_no')
      .order('attendance_date');

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'No attendance data found for the selected filters' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to generate filtered attendance report' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: 'Failed to generate filtered attendance report' });
    }

    // Process data to match original hierarchical structure
    const result: any[] = [];

    data?.forEach((record: any) => {
      let dept = result.find((d) => d.dept_id === (record.department as any)?.department_id);
      if (!dept) {
        dept = { 
          dept_id: (record.department as any)?.department_id,
          dept_name: (record.department as any)?.department_name, 
          classes: [] 
        };
        result.push(dept);
      }

      let cls = dept.classes.find((c: any) => c.class_id === (record.class as any)?.class_id);
      if (!cls) {
        cls = { 
          class_id: (record.class as any)?.class_id,
          class_name: (record.class as any)?.class_name, 
          students: [] 
        };
        dept.classes.push(cls);
      }

      let student = cls.students.find(
        (s: any) => s.student_id === (record.student as any)?.roll_no
      );
      if (!student) {
        student = {
          student_id: (record.student as any)?.roll_no,
          student_name: (record.student as any)?.student_name,
          attendance: [],
        };
        cls.students.push(student);
      }

      student.attendance.push({
        attendance_date: record.attendance_date,
        hour_name: (record.hour as any)?.hour_name,
        status: record.status,
      });
    });

    return result;
  }

  // Get attendance report with hierarchical structure
  getAttendanceReport(payload: { from_date: string; to_date: string }): Observable<any> {
    return from(this.handleGetAttendanceReport(payload));
  }

  private async handleGetAttendanceReport(payload: { from_date: string; to_date: string }) {
    const { data, error, status } = await this.supabase
      .from('attendance')
      .select(
        `
        attendance_date,
        status,
        student:roll_no (
          roll_no,
          student_name
        ),
        department:department_id (
          department_name
        ),
        class:class_id (
          class_name
        ),
        hour:hour_id (
          hour_name
        )
      `
      )
      .gte('attendance_date', payload.from_date)
      .lte('attendance_date', payload.to_date)
      .order('department_id')
      .order('class_id')
      .order('roll_no')
      .order('attendance_date');

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'No attendance data found for the selected date range' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to generate attendance report' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: 'Failed to generate attendance report' });
    }

    // Process data to match original hierarchical structure
    const result: any[] = [];

    data?.forEach((record: any) => {
      let dept = result.find((d) => d.dept_name === (record.department as any)?.department_name);
      if (!dept) {
        dept = { dept_name: (record.department as any)?.department_name, classes: [] };
        result.push(dept);
      }

      let cls = dept.classes.find((c: any) => c.class_name === (record.class as any)?.class_name);
      if (!cls) {
        cls = { class_name: (record.class as any)?.class_name, students: [] };
        dept.classes.push(cls);
      }

      let student = cls.students.find(
        (s: any) => s.student_id === (record.student as any)?.roll_no
      );
      if (!student) {
        student = {
          student_id: (record.student as any)?.roll_no,
          student_name: (record.student as any)?.student_name,
          attendance: [],
        };
        cls.students.push(student);
      }

      student.attendance.push({
        attendance_date: record.attendance_date,
        hour_name: (record.hour as any)?.hour_name,
        status: record.status,
      });
    });

    return result;
  }

  // Additional methods that were in original but missing in API service
  fetchAllTeachers(): Observable<any> {
    return from(this.handleFetchAllTeachers());
  }

  private async handleFetchAllTeachers() {
    const { data, error, status } = await this.supabase
      .from('teacher')
      .select(
        `
        teacher_id,
        teacher_name,
        username,
        password,
        experience_years,
        department:department_id (
          department_name
        )
      `
      )
      .order('teacher_id');

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'No teachers found' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to fetch teachers' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: 'Failed to fetch teachers' });
    }

    // Transform to match original format
    return data?.map((teacher) => ({
      teacher_id: teacher.teacher_id,
      teacher_name: teacher.teacher_name,
      username: teacher.username,
      password: teacher.password,
      specialised_subject: null, // This field was in original but not in our Supabase schema
      years_of_experience: teacher.experience_years,
      dept_name: (teacher.department as any)?.department_name,
    }));
  }

  addTeacher(payload: {
    teacher_name: string;
    years_of_experience?: number;
    username: string;
    password: string;
    specialised_subject?: string;
    dept_id: number;
  }): Observable<any> {
    return from(this.handleAddTeacher(payload));
  }

  private async handleAddTeacher(payload: any) {
    // Validate required fields
    if (!payload.teacher_name || !payload.username || !payload.password || !payload.dept_id) {
      throw new HttpErrorResponse({ error: 'Missing required fields' });
    }

    // Check if username already exists
    const { data: existingUser, error: checkError, status: checkStatus } = await this.supabase
      .from('teacher')
      .select('teacher_id')
      .eq('username', payload.username);

    if (checkStatus.toString().startsWith('4') || checkStatus.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: checkError?.message || 'Failed to validate username' });
    }
    if (!checkError && existingUser && existingUser.length > 0) {
      throw new HttpErrorResponse({ error: 'Teacher with this username already exists' });
    }

    // Insert new teacher
    const { data, error, status } = await this.supabase
      .from('teacher')
      .insert([
        {
          teacher_name: payload.teacher_name,
          experience_years: payload.years_of_experience || 0,
          username: payload.username,
          password: payload.password,
          department_id: payload.dept_id,
        },
      ])
      .select('teacher_id')
      .single();

    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to add teacher' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: error.message });
    }

    return {
      message: 'Teacher added successfully',
      teacher_id: data.teacher_id,
    };
  }

  // Update teacher with username conflict check
  updateTeacher(payload: any): Observable<any> {
    return from(this.handleUpdateTeacher(payload));
  }

  private async handleUpdateTeacher(payload: any) {
    if (!payload.teacher_id) {
      throw new HttpErrorResponse({ error: 'teacher_id is required' });
    }

    // Check username conflict (exclude current teacher)
    const { data: existingUser, error: checkError, status: checkStatus } = await this.supabase
      .from('teacher')
      .select('teacher_id')
      .eq('username', payload.username)
      .neq('teacher_id', payload.teacher_id);

    if (checkStatus.toString().startsWith('4') || checkStatus.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: checkError?.message || 'Failed to validate username' });
    }
    if (!checkError && existingUser && existingUser.length > 0) {
      throw new HttpErrorResponse({ error: 'Another teacher already uses this username' });
    }

    // Update teacher
    const { error, count, status } = await this.supabase
      .from('teacher')
      .update({
        teacher_name: payload.teacher_name,
        experience_years: payload.years_of_experience,
        username: payload.username,
        password: payload.password,
        department_id: payload.dept_id,
      })
      .eq('teacher_id', payload.teacher_id);

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'Teacher not found' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to update teacher' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: error.message });
    }

    if (count === 0) {
      throw new HttpErrorResponse({ error: 'Teacher not found' });
    }

    return { message: 'Teacher updated successfully' };
  }
  deleteTeacher(payload: { teacher_id: number }): Observable<any> {
    return from(this.handleDeleteTeacher(payload));
  }

  private async handleDeleteTeacher(payload: { teacher_id: number }) {
    if (!payload.teacher_id) {
      throw new HttpErrorResponse({ error: 'teacher_id is required' });
    }

    // Note: In original code, attendance records weren't deleted when teacher was deleted
    // Following that same logic here
    const { error, count, status } = await this.supabase
      .from('teacher')
      .delete()
      .eq('teacher_id', payload.teacher_id);

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'Teacher not found' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to delete teacher' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: error.message });
    }

    if (count === 0) {
      throw new HttpErrorResponse({ error: 'Teacher not found' });
    }

    return { message: 'Teacher removed successfully' };
  }

  // Comprehensive attendance backup API
  getAllAttendanceBackupData(): Observable<any> {
    return from(this.handleGetAllAttendanceBackupData());
  }

  private async handleGetAllAttendanceBackupData() {
    const { data, error, status } = await this.supabase
      .from('attendance')
      .select(
        `
        attendance_date,
        status,
        roll_no,
        department_id,
        class_id,
        teacher_id,
        hour_id,
        student:roll_no (
          roll_no,
          student_name
        ),
        department:department_id (
          department_id,
          department_name
        ),
        class:class_id (
          class_id,
          class_name
        ),
        teacher:teacher_id (
          teacher_id,
          teacher_name
        ),
        hour:hour_id (
          hour_id,
          hour_name
        )
      `
      )
      .order('department_id')
      .order('class_id')
      .order('attendance_date')
      .order('roll_no');

    if (status === 406) {
      throw new HttpErrorResponse({ error: 'No attendance data found' });
    }
    if (status.toString().startsWith('4') || status.toString().startsWith('5')) {
      throw new HttpErrorResponse({ error: error?.message || 'Failed to fetch attendance backup data' });
    }
    if (error) {
      throw new HttpErrorResponse({ error: 'Failed to fetch attendance backup data' });
    }

    // Format data for backup structure: dept -> class -> month -> student details
    const backupData: any[] = [];
    
    data?.forEach((record: any) => {
      const attendanceMonth = new Date(record.attendance_date).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long' 
      });
      
      let dept = backupData.find((d) => d.department_id === record.department_id);
      if (!dept) {
        dept = {
          department_id: record.department_id,
          department_name: (record.department as any)?.department_name,
          classes: []
        };
        backupData.push(dept);
      }

      let cls = dept.classes.find((c: any) => c.class_id === record.class_id);
      if (!cls) {
        cls = {
          class_id: record.class_id,
          class_name: (record.class as any)?.class_name,
          months: []
        };
        dept.classes.push(cls);
      }

      let month = cls.months.find((m: any) => m.month === attendanceMonth);
      if (!month) {
        month = {
          month: attendanceMonth,
          students: []
        };
        cls.months.push(month);
      }

      let student = month.students.find((s: any) => s.roll_no === record.roll_no);
      if (!student) {
        student = {
          roll_no: record.roll_no,
          student_name: (record.student as any)?.student_name,
          attendance_records: [],
          total_days: 0,
          present_days: 0,
          attendance_ratio: 0
        };
        month.students.push(student);
      }

      student.attendance_records.push({
        date: record.attendance_date,
        hour: (record.hour as any)?.hour_name,
        status: record.status,
        teacher_name: (record.teacher as any)?.teacher_name
      });

      // Update attendance statistics
      student.total_days = student.attendance_records.length;
      student.present_days = student.attendance_records.filter((r: any) => r.status === 'Present').length;
      student.attendance_ratio = student.total_days > 0 ? 
        ((student.present_days / student.total_days) * 100).toFixed(2) + '%' : '0%';
    });

    return backupData;
  }
}
