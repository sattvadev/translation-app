"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Mailer = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
// Create a development transporter that logs to console
const transporter = nodemailer_1.default.createTransport({
    host: 'localhost',
    port: 1025,
    secure: false,
    auth: {
        user: 'test@example.com',
        pass: 'testpass',
    },
    // For development, we'll use a test account
    tls: {
        rejectUnauthorized: false,
    },
});
// Email templates
const emailTemplates = {
    INVITED: (data, task) => ({
        subject: `You've been invited to work on task: ${task.language}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Task Invitation</h2>
        <p>Hello,</p>
        <p>You have been invited to work on a translation task:</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Task Details</h3>
          <p><strong>Language:</strong> ${task.language}</p>
          <p><strong>Status:</strong> ${task.status}</p>
          <p><strong>Project:</strong> ${data.projectName || 'Unknown Project'}</p>
        </div>
        <p>Click the link below to view the task:</p>
        <a href="${data.taskUrl || '#'}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Task</a>
        <p style="margin-top: 30px; color: #666; font-size: 14px;">
          This is an automated notification from the translation system.
        </p>
      </div>
    `,
    }),
    COMMENTED: (data, task) => ({
        subject: `New comment on task: ${task.language}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New Comment</h2>
        <p>Hello,</p>
        <p>A new comment has been added to a task you're assigned to:</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Task Details</h3>
          <p><strong>Language:</strong> ${task.language}</p>
          <p><strong>Status:</strong> ${task.status}</p>
          <p><strong>Project:</strong> ${data.projectName || 'Unknown Project'}</p>
        </div>
        <div style="background-color: #e9ecef; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h4 style="margin-top: 0;">Comment by ${data.author}</h4>
          <p style="margin-bottom: 0;">${data.commentText}</p>
        </div>
        <p>Click the link below to view the task and respond:</p>
        <a href="${data.taskUrl || '#'}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Task</a>
        <p style="margin-top: 30px; color: #666; font-size: 14px;">
          This is an automated notification from the translation system.
        </p>
      </div>
    `,
    }),
    STATUS_CHANGED: (data, task) => ({
        subject: `Task status updated: ${task.language}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Task Status Updated</h2>
        <p>Hello,</p>
        <p>The status of a task you're assigned to has been updated:</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Task Details</h3>
          <p><strong>Language:</strong> ${task.language}</p>
          <p><strong>Previous Status:</strong> ${data.previousStatus || 'Unknown'}</p>
          <p><strong>New Status:</strong> ${task.status}</p>
          <p><strong>Project:</strong> ${data.projectName || 'Unknown Project'}</p>
        </div>
        <p>Click the link below to view the task:</p>
        <a href="${data.taskUrl || '#'}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Task</a>
        <p style="margin-top: 30px; color: #666; font-size: 14px;">
          This is an automated notification from the translation system.
        </p>
      </div>
    `,
    }),
    VERSION_CREATED: (data, task) => ({
        subject: `New version created for task: ${task.language}`,
        html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New Version Created</h2>
        <p>Hello,</p>
        <p>A new version has been created for a task you're assigned to:</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Task Details</h3>
          <p><strong>Language:</strong> ${task.language}</p>
          <p><strong>Status:</strong> ${task.status}</p>
          <p><strong>Version:</strong> ${data.versionNumber || 'Unknown'}</p>
          <p><strong>Project:</strong> ${data.projectName || 'Unknown Project'}</p>
        </div>
        <p>Click the link below to view the task and see the changes:</p>
        <a href="${data.taskUrl || '#'}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Task</a>
        <p style="margin-top: 30px; color: #666; font-size: 14px;">
          This is an automated notification from the translation system.
        </p>
      </div>
    `,
    }),
};
class Mailer {
    static async sendEmail(emailData) {
        try {
            const mailOptions = {
                from: 'noreply@translation-system.com',
                to: emailData.to,
                subject: emailData.subject,
                html: emailData.html,
            };
            // In development, log the email to console
            console.log('📧 EMAIL SENT:');
            console.log('To:', emailData.to);
            console.log('Subject:', emailData.subject);
            console.log('HTML Content:');
            console.log(emailData.html);
            console.log('---');
            // For development, we'll just log instead of actually sending
            // In production, you would uncomment the line below:
            // await transporter.sendMail(mailOptions);
        }
        catch (error) {
            console.error('Failed to send email:', error);
            // Don't throw - we don't want email failures to crash the request
        }
    }
    static async sendActivityNotification(activity, task, assignees, projectName, baseUrl = 'http://localhost:3000') {
        const activityType = activity.type;
        // Only send emails for INVITED and COMMENTED events
        if (activityType !== 'INVITED' && activityType !== 'COMMENTED') {
            return;
        }
        const template = emailTemplates[activityType];
        if (!template) {
            console.warn(`No email template found for activity type: ${activityType}`);
            return;
        }
        const data = JSON.parse(activity.data);
        const taskUrl = `${baseUrl}/projects/${activity.projectId}/tasks/${activity.taskId}`;
        const emailContent = template({
            ...data,
            projectName,
            taskUrl,
        }, task);
        // Send email to all assignees
        for (const assignee of assignees) {
            if (assignee && assignee.trim()) {
                await this.sendEmail({
                    to: assignee,
                    subject: emailContent.subject,
                    html: emailContent.html,
                });
            }
        }
    }
}
exports.Mailer = Mailer;
//# sourceMappingURL=mailer.js.map