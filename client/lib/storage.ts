import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  Lead,
  Campaign,
  CallLog,
  Task,
  SMSTemplate,
  SessionStats,
  TimelineEvent,
  DispositionType,
} from "@/types";

const KEYS = {
  LEADS: "powerdialer_leads",
  CAMPAIGNS: "powerdialer_campaigns",
  CALL_LOGS: "powerdialer_call_logs",
  TASKS: "powerdialer_tasks",
  SMS_TEMPLATES: "powerdialer_sms_templates",
  SESSION_STATS: "powerdialer_session_stats",
  TIMELINE: "powerdialer_timeline",
  SETTINGS: "powerdialer_settings",
  DIAL_QUEUE: "powerdialer_dial_queue",
};

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export async function getLeads(): Promise<Lead[]> {
  const data = await AsyncStorage.getItem(KEYS.LEADS);
  return data ? JSON.parse(data) : [];
}

export async function saveLead(lead: Omit<Lead, "id" | "createdAt" | "updatedAt" | "callCount">): Promise<Lead> {
  const leads = await getLeads();
  const newLead: Lead = {
    ...lead,
    id: generateId(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    callCount: 0,
  };
  leads.push(newLead);
  await AsyncStorage.setItem(KEYS.LEADS, JSON.stringify(leads));
  return newLead;
}

export async function saveLeads(newLeads: Omit<Lead, "id" | "createdAt" | "updatedAt" | "callCount">[]): Promise<Lead[]> {
  const existingLeads = await getLeads();
  const createdLeads: Lead[] = newLeads.map((lead) => ({
    ...lead,
    id: generateId(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    callCount: 0,
  }));
  const allLeads = [...existingLeads, ...createdLeads];
  await AsyncStorage.setItem(KEYS.LEADS, JSON.stringify(allLeads));
  return createdLeads;
}

export async function updateLead(id: string, updates: Partial<Lead>): Promise<Lead | null> {
  const leads = await getLeads();
  const index = leads.findIndex((l) => l.id === id);
  if (index === -1) return null;
  leads[index] = { ...leads[index], ...updates, updatedAt: Date.now() };
  await AsyncStorage.setItem(KEYS.LEADS, JSON.stringify(leads));
  return leads[index];
}

export async function deleteLead(id: string): Promise<boolean> {
  const leads = await getLeads();
  const filtered = leads.filter((l) => l.id !== id);
  await AsyncStorage.setItem(KEYS.LEADS, JSON.stringify(filtered));
  return true;
}

export async function getLeadsByStatus(status: DispositionType | "pending"): Promise<Lead[]> {
  const leads = await getLeads();
  return leads.filter((l) => l.status === status);
}

export async function getLeadsByCampaign(campaignId: string): Promise<Lead[]> {
  const leads = await getLeads();
  return leads.filter((l) => l.campaignId === campaignId);
}

export async function getCampaigns(): Promise<Campaign[]> {
  const data = await AsyncStorage.getItem(KEYS.CAMPAIGNS);
  return data ? JSON.parse(data) : [];
}

export async function saveCampaign(campaign: Omit<Campaign, "id" | "createdAt">): Promise<Campaign> {
  const campaigns = await getCampaigns();
  const newCampaign: Campaign = {
    ...campaign,
    id: generateId(),
    createdAt: Date.now(),
  };
  campaigns.push(newCampaign);
  await AsyncStorage.setItem(KEYS.CAMPAIGNS, JSON.stringify(campaigns));
  return newCampaign;
}

export async function updateCampaign(id: string, updates: Partial<Campaign>): Promise<Campaign | null> {
  const campaigns = await getCampaigns();
  const index = campaigns.findIndex((c) => c.id === id);
  if (index === -1) return null;
  campaigns[index] = { ...campaigns[index], ...updates };
  await AsyncStorage.setItem(KEYS.CAMPAIGNS, JSON.stringify(campaigns));
  return campaigns[index];
}

export async function deleteCampaign(id: string): Promise<boolean> {
  const campaigns = await getCampaigns();
  const filtered = campaigns.filter((c) => c.id !== id);
  await AsyncStorage.setItem(KEYS.CAMPAIGNS, JSON.stringify(filtered));
  const leads = await getLeads();
  const filteredLeads = leads.filter((l) => l.campaignId !== id);
  await AsyncStorage.setItem(KEYS.LEADS, JSON.stringify(filteredLeads));
  return true;
}

export async function getCallLogs(): Promise<CallLog[]> {
  const data = await AsyncStorage.getItem(KEYS.CALL_LOGS);
  return data ? JSON.parse(data) : [];
}

export async function saveCallLog(log: Omit<CallLog, "id">): Promise<CallLog> {
  const logs = await getCallLogs();
  const newLog: CallLog = { ...log, id: generateId() };
  logs.push(newLog);
  await AsyncStorage.setItem(KEYS.CALL_LOGS, JSON.stringify(logs));
  return newLog;
}

export async function getCallLogsByLead(leadId: string): Promise<CallLog[]> {
  const logs = await getCallLogs();
  return logs.filter((l) => l.leadId === leadId);
}

export async function getTasks(): Promise<Task[]> {
  const data = await AsyncStorage.getItem(KEYS.TASKS);
  return data ? JSON.parse(data) : [];
}

export async function saveTask(task: Omit<Task, "id" | "createdAt">): Promise<Task> {
  const tasks = await getTasks();
  const newTask: Task = { ...task, id: generateId(), createdAt: Date.now() };
  tasks.push(newTask);
  await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
  return newTask;
}

export async function updateTask(id: string, updates: Partial<Task>): Promise<Task | null> {
  const tasks = await getTasks();
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;
  tasks[index] = { ...tasks[index], ...updates };
  await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
  return tasks[index];
}

export async function completeTask(id: string): Promise<boolean> {
  const tasks = await getTasks();
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return false;
  tasks[index].isCompleted = true;
  await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
  return true;
}

export async function deleteTask(id: string): Promise<boolean> {
  const tasks = await getTasks();
  const filtered = tasks.filter((t) => t.id !== id);
  await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(filtered));
  return true;
}

export async function getPendingTasks(): Promise<Task[]> {
  const tasks = await getTasks();
  return tasks.filter((t) => !t.isCompleted).sort((a, b) => a.scheduledFor - b.scheduledFor);
}

export async function getTasksDueToday(): Promise<Task[]> {
  const tasks = await getPendingTasks();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tasks.filter((t) => t.scheduledFor >= today.getTime() && t.scheduledFor < tomorrow.getTime());
}

export async function getSMSTemplates(): Promise<SMSTemplate[]> {
  const data = await AsyncStorage.getItem(KEYS.SMS_TEMPLATES);
  if (!data) {
    const defaults: SMSTemplate[] = [
      {
        id: "1",
        name: "Follow Up",
        content: "Hey {{firstName}}, thanks for the quick chat. As mentioned, this is about {{company}}. Let me know a good time to reconnect.",
        disposition: "follow_up",
        isDefault: true,
      },
      {
        id: "2",
        name: "Meeting Confirmation",
        content: "Hi {{firstName}}, looking forward to our meeting. Talk soon!",
        disposition: "meeting_booked",
        isDefault: true,
      },
    ];
    await AsyncStorage.setItem(KEYS.SMS_TEMPLATES, JSON.stringify(defaults));
    return defaults;
  }
  return JSON.parse(data);
}

export async function saveSMSTemplate(template: Omit<SMSTemplate, "id">): Promise<SMSTemplate> {
  const templates = await getSMSTemplates();
  const newTemplate: SMSTemplate = { ...template, id: generateId() };
  templates.push(newTemplate);
  await AsyncStorage.setItem(KEYS.SMS_TEMPLATES, JSON.stringify(templates));
  return newTemplate;
}

export async function getSessionStats(): Promise<SessionStats> {
  const data = await AsyncStorage.getItem(KEYS.SESSION_STATS);
  if (!data) {
    return {
      callsMade: 0,
      connected: 0,
      notAnswered: 0,
      meetingsBooked: 0,
      won: 0,
      totalDuration: 0,
      startedAt: Date.now(),
    };
  }
  return JSON.parse(data);
}

export async function updateSessionStats(updates: Partial<SessionStats>): Promise<SessionStats> {
  const stats = await getSessionStats();
  const updated = { ...stats, ...updates };
  await AsyncStorage.setItem(KEYS.SESSION_STATS, JSON.stringify(updated));
  return updated;
}

export async function resetSessionStats(): Promise<SessionStats> {
  const fresh: SessionStats = {
    callsMade: 0,
    connected: 0,
    notAnswered: 0,
    meetingsBooked: 0,
    won: 0,
    totalDuration: 0,
    startedAt: Date.now(),
  };
  await AsyncStorage.setItem(KEYS.SESSION_STATS, JSON.stringify(fresh));
  return fresh;
}

export async function getTimeline(leadId: string): Promise<TimelineEvent[]> {
  const data = await AsyncStorage.getItem(KEYS.TIMELINE);
  const all: TimelineEvent[] = data ? JSON.parse(data) : [];
  return all.filter((e) => e.leadId === leadId).sort((a, b) => b.createdAt - a.createdAt);
}

export async function addTimelineEvent(event: Omit<TimelineEvent, "id" | "createdAt">): Promise<TimelineEvent> {
  const data = await AsyncStorage.getItem(KEYS.TIMELINE);
  const all: TimelineEvent[] = data ? JSON.parse(data) : [];
  const newEvent: TimelineEvent = { ...event, id: generateId(), createdAt: Date.now() };
  all.push(newEvent);
  await AsyncStorage.setItem(KEYS.TIMELINE, JSON.stringify(all));
  return newEvent;
}

export async function getDialQueue(campaignId: string): Promise<Lead[]> {
  const leads = await getLeadsByCampaign(campaignId);
  return leads.filter((l) => l.status === "pending" || l.status === "follow_up" || l.status === "call_back");
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}

export async function getSettings(): Promise<Record<string, any>> {
  const data = await AsyncStorage.getItem(KEYS.SETTINGS);
  return data ? JSON.parse(data) : {
    dialDelay: 5,
    ringTimeout: 30,
    autoSms: {
      follow_up: true,
      meeting_booked: true,
    },
    businessHours: {
      start: 9,
      end: 18,
    },
  };
}

export async function updateSettings(updates: Record<string, any>): Promise<Record<string, any>> {
  const settings = await getSettings();
  const updated = { ...settings, ...updates };
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(updated));
  return updated;
}

export async function updateSMSTemplate(id: string, updates: Partial<SMSTemplate>): Promise<SMSTemplate | null> {
  const templates = await getSMSTemplates();
  const index = templates.findIndex((t) => t.id === id);
  if (index === -1) return null;
  templates[index] = { ...templates[index], ...updates };
  await AsyncStorage.setItem(KEYS.SMS_TEMPLATES, JSON.stringify(templates));
  return templates[index];
}

export async function deleteSMSTemplate(id: string): Promise<boolean> {
  const templates = await getSMSTemplates();
  const filtered = templates.filter((t) => t.id !== id);
  await AsyncStorage.setItem(KEYS.SMS_TEMPLATES, JSON.stringify(filtered));
  return true;
}

export async function getDailyStats(): Promise<Array<{ date: string; calls: number; meetings: number; won: number }>> {
  const callLogs = await getCallLogs();
  const dailyMap = new Map<string, { calls: number; meetings: number; won: number }>();

  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    dailyMap.set(dateStr, { calls: 0, meetings: 0, won: 0 });
  }

  callLogs.forEach((log) => {
    const dateStr = new Date(log.startedAt).toISOString().split("T")[0];
    if (dailyMap.has(dateStr)) {
      const current = dailyMap.get(dateStr)!;
      current.calls++;
      if (log.disposition === "meeting_booked") current.meetings++;
      if (log.disposition === "won") current.won++;
    }
  });

  return Array.from(dailyMap.entries()).map(([date, stats]) => ({
    date,
    ...stats,
  }));
}
