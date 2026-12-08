import { BaseCommand, flags } from "@adonisjs/core/ace";
import type { CommandOptions } from "@adonisjs/core/types/ace";
import SendMonthlyRecapService from "../services/send-monthly-recap.ts";

/**
 * Manual entry point for the monthly recruiting recap.
 *
 * The app has no staging environment — `studio2stadium-dev` serves
 * api.studio2stadium.com — so always run with --dry-run first and read the
 * recipient list before sending for real.
 */
export default class SendMonthlyRecap extends BaseCommand {
  static commandName = "send:monthly-recap";
  static description =
    "Send the monthly recruiting recap email (use --dry-run first)";

  static options: CommandOptions = {
    startApp: true,
  };

  @flags.boolean({
    description: "Resolve recipients and log them without sending anything",
    default: false,
  })
  declare dryRun: boolean;

  async run() {
    const result = await new SendMonthlyRecapService().run({
      dryRun: this.dryRun,
    });

    if (result.skipped) {
      this.logger.warning(
        `Skipped: CRON_EMAILS_ENABLED is not true. ${result.recipients} recipient(s) would have been emailed for ${result.month}.`
      );
      return;
    }

    if (result.dryRun) {
      this.logger.info(
        `Dry run (${result.month}): ${result.recipients} recipient(s), nothing sent.`
      );
      return;
    }

    this.logger.success(
      `Sent ${result.sent}/${result.recipients} for ${result.month}, ${result.failed} failed.`
    );

    if (result.failed > 0) {
      this.exitCode = 1;
    }
  }
}
