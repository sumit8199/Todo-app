export interface TodoRecord {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
  internalSeq: number;
}
