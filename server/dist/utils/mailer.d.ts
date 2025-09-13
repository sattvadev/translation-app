import { Activity, Task } from '@prisma/client';
export interface EmailData {
    to: string;
    subject: string;
    html: string;
}
export declare class Mailer {
    static sendEmail(emailData: EmailData): Promise<void>;
    static sendActivityNotification(activity: Activity, task: Task, assignees: string[], projectName: string, baseUrl?: string): Promise<void>;
}
//# sourceMappingURL=mailer.d.ts.map