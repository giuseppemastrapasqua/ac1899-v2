export type CommunityPoll = { id: string; question: string; options: string[]; video_url: string | null; closes_at: string; open: boolean; votes: number[]; total: number };
export type CommunityFixture = { id: string; date: string; home: string; away: string; open: boolean };
export type CommunityRanking = { nickname: string; points: number; exact: number; played: number };
export type CommunityQuestion = { id: string; question: string; status: "new" | "read" | "selected"; created_at: string; nickname: string };
export type CommunityData = {
  poll: CommunityPoll | null;
  fixture: CommunityFixture | null;
  leaderboard: CommunityRanking[];
  account: boolean;
  nickname: string | null;
  vote: number | null;
  prediction: { home: number; away: number } | null;
  admin: boolean;
  questions?: CommunityQuestion[];
};
