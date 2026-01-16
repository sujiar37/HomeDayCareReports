export interface Child {
  id: number;
  name: string;
  parentName: string;
  parentPhone: string;
}

export const children: Child[] = [
  { id: 1, name: "Ava", parentName: "Parent of Ava", parentPhone: "+1555000001" },
  { id: 2, name: "Leo", parentName: "Parent of Leo", parentPhone: "+1555000002" },
  { id: 3, name: "Mia", parentName: "Parent of Mia", parentPhone: "+1555000003" }
];