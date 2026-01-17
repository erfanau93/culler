export type DispositionType =
  | "not_answered"
  | "not_interested"
  | "follow_up"
  | "call_back"
  | "meeting_booked"
  | "won"
  | "dnc";

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  company?: string;
  timezone?: string;
  customFields?: Record<string, string>;
  campaignId: string;
  status: DispositionType | "pending";
  createdAt: number;
  updatedAt: number;
  lastCalledAt?: number;
  callCount: number;
  notes?: string;
}

export interface Campaign {
  id: string;
  name: string;
  createdAt: number;
  leadCount: number;
  calledCount: number;
  isActive: boolean;
}

export interface CallLog {
  id: string;
  leadId: string;
  campaignId: string;
  startedAt: number;
  endedAt?: number;
  duration: number;
  disposition?: DispositionType;
  notes?: string;
}

export interface Task {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  type: "call_back" | "follow_up" | "meeting";
  scheduledFor: number;
  createdAt: number;
  isCompleted: boolean;
  notes?: string;
}

export interface SMSTemplate {
  id: string;
  name: string;
  content: string;
  disposition?: DispositionType;
  isDefault: boolean;
}

export interface SessionStats {
  callsMade: number;
  connected: number;
  notAnswered: number;
  meetingsBooked: number;
  won: number;
  totalDuration: number;
  startedAt: number;
}

export interface TimelineEvent {
  id: string;
  leadId: string;
  type: "call" | "sms" | "email" | "note";
  createdAt: number;
  data: {
    disposition?: DispositionType;
    duration?: number;
    content?: string;
    templateName?: string;
  };
}
