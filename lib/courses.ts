export type Course = {
  id: string;
  title: string;
  description: string;
  credits: number;
  isElective: boolean;
  likes: number;
};


const courses: Course[] = [
  { 
    id: "modern-frontend", 
    title: "Modern Frontend: React & Next.js", 
    description: "React 19, Server Components, and the App Router.", 
    credits: 5, 
    isElective: false, 
    likes: 24 
  },
  { 
    id: "backend-fastapi", 
    title: "Backend Foundations: FastAPI", 
    description: "Async REST APIs in Python with FastAPI and Pydantic.", 
    credits: 5, 
    isElective: false, 
    likes: 19
  },
  { 
    id: "databases-postgresql", 
    title: "Relational Databases: PostgreSQL", 
    description: "Schema design, SQLAlchemy, and migrations with Alembic.", 
    credits: 5, 
    isElective: false, 
    likes: 15 
  },
  {
    id: "machine-learning",
    title: "Introduction to Machine Learning",
    description: "Supervised learning, Scikit-Learn, and neural networks fundamentals.",
    credits: 6,
    isElective: true,
    likes: 18,
  },
  {
    id: "ui-ux-design",
    title: "UI/UX Design Principles",
    description: "Wireframing, user research, and modern interface design systems.",
    credits: 3,
    isElective: true,
    likes: 27,
  },
  {
    id: "cloud-computing",
    title: "Cloud Computing & DevOps",
    description: "Docker, Kubernetes, CI/CD pipelines, and AWS deployment basics.",
    credits: 5,
    isElective: true,
    likes: 29,
  },
]; 

function delay<T>(value: T, ms = 300): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}


export async function getCourses(): Promise<Course[]> {
  return delay(courses);
}


export async function getCourse(id: string): Promise<Course | undefined> {
  return delay(courses.find((c) => c.id === id));
}
