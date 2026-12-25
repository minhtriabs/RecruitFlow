import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { logInfo } from '../../../shared/logger.js';
import type { InvitationMail, InvitationMailer } from './invitations.types.js';

/**
 * Development mailer (T4-1): writes each email to a file in `directory` instead of sending it. The link contains the
 * token, so it goes only to that local file and never to the log. Production refuses to start without a real
 * provider (config.ts).
 */
export function createDevFileMailer(directory: string): InvitationMailer {
  return {
    async sendInvitation(mail: InvitationMail): Promise<void> {
      await mkdir(directory, { recursive: true });
      const safeTo = mail.to.replace(/[^a-z0-9@._-]/gi, '_');
      const file = path.join(directory, `${new Date().toISOString().replace(/[:.]/g, '-')}-invitation-${safeTo}.txt`);
      await writeFile(file, [
        `To: ${mail.to}`,
        `Subject: You are invited to ${mail.organizationName} on RecruitFlow`,
        '',
        `${mail.inviterName} invited you to join ${mail.organizationName} as ${mail.role}.`,
        `Accept before ${mail.expiresAt.toISOString()}:`,
        mail.link,
        '',
      ].join('\n'), 'utf8');
      logInfo('invitation_mail_written', { file });
    },
  };
}
