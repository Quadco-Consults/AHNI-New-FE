/**
 * Test Data Fixtures for E2E Tests
 * Contains sample data for aptitude test features
 */

export const testUsers = {
  hrManager: {
    email: 'hr@ahni.com',
    password: 'Test123!',
    name: 'HR Manager',
  },
  applicant: {
    email: 'applicant@test.com',
    password: 'Test123!',
    name: 'Test Applicant',
  },
};

export const sampleTest = {
  title: 'Software Engineer Assessment',
  description: 'Technical assessment for software engineering positions',
  durationMinutes: 60,
  passingScore: 70,
  totalMarks: 100,
  randomizeQuestions: false,
};

export const sampleQuestions = {
  multipleChoice: {
    questionText: 'What is the time complexity of binary search?',
    questionType: 'MULTIPLE_CHOICE',
    category: 'TECHNICAL',
    difficulty_level: 'MEDIUM',
    tags: ['algorithms', 'complexity', 'search'],
    options: [
      { key: 'A', text: 'O(n)' },
      { key: 'B', text: 'O(log n)' },
      { key: 'C', text: 'O(n^2)' },
      { key: 'D', text: 'O(1)' },
    ],
    correctAnswer: 'B',
    marks: 10,
  },
  trueFalse: {
    questionText: 'Python is a compiled language',
    questionType: 'TRUE_FALSE',
    category: 'TECHNICAL',
    difficulty_level: 'EASY',
    tags: ['python', 'basics'],
    correctAnswer: 'FALSE',
    marks: 5,
  },
  essay: {
    questionText: 'Describe your approach to solving complex problems',
    questionType: 'ESSAY',
    category: 'ANALYTICAL',
    difficulty_level: 'HARD',
    tags: ['problem-solving', 'critical-thinking'],
    marks: 20,
  },
};

export const filterOptions = {
  status: ['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'GRADED'],
  result: ['passed', 'failed'],
  scoreRanges: ['0-40', '40-60', '60-80', '80-100'],
  difficulty: ['EASY', 'MEDIUM', 'HARD'],
};
