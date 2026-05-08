/**
 * DIU CGPA Calculator Constants & Types
 */

export interface GradingScale {
  min: number;
  max: number;
  grade: string;
  gpa: number;
}

export const DIU_GRADING_SCALE: GradingScale[] = [
  { min: 80, max: 100, grade: 'A+', gpa: 4.00 },
  { min: 75, max: 79.99, grade: 'A', gpa: 3.75 },
  { min: 70, max: 74.99, grade: 'A-', gpa: 3.50 },
  { min: 65, max: 69.99, grade: 'B+', gpa: 3.25 },
  { min: 60, max: 64.99, grade: 'B', gpa: 3.00 },
  { min: 55, max: 59.99, grade: 'B-', gpa: 2.75 },
  { min: 50, max: 54.99, grade: 'C+', gpa: 2.50 },
  { min: 45, max: 49.99, grade: 'C', gpa: 2.25 },
  { min: 40, max: 44.99, grade: 'D', gpa: 2.00 },
  { min: 0, max: 39.99, grade: 'F', gpa: 0.00 },
];

export const MAX_MARKS = {
  attendance: 100, // Percentage
  assignment: 5,
  presentation: 8,
  quiz: 15, // Individually 15, converted total is 15
  midTerm: 25,
  finalExam: 40,
};

export interface MarksState {
  attendance: string | number;
  assignment: string | number;
  presentation: string | number;
  quiz1: string | number;
  quiz2: string | number;
  quiz3: string | number;
  midTerm: string | number;
  finalExam: string | number;
}

export interface CalculationResult {
  totalMarks: number;
  attendanceMarks: number;
  convertedQuizMarks: number;
  grade: string;
  gpa: number;
  status: 'PASS' | 'FAIL';
  warnings: string[];
}

export interface Course {
  id: string;
  name: string;
  credits: string | number;
  gradePoint: string | number;
}

export interface Semester {
  id: string;
  name: string;
  sgpa: string | number;
  credits: string | number;
}
