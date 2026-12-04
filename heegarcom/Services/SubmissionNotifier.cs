using System.Net;
using System.Net.Mail;
using System.Text;

namespace heegarcom.Services;

// Emails Adam whenever a person submits a form on the site (DebtHelper referral/partner forms, and the UBD and
// MarahMutual contact forms), with every field they filled in and the page they submitted from. The endpoints
// call this only after their bot filters (honeypot + minimum fill time) pass, so bots never trigger a message.
//
// SMTP settings come from the "Smtp" config section (Host, Port, UserName, Password, From). The deploy workflow
// writes them into appsettings.Production.json from GitHub secrets, so they never live in the repo. With no Host
// configured (local dev, or before the secrets exist) nothing is sent. A failed send is logged and swallowed:
// DebtHelper submissions are already saved, and the visitor should still see success.
internal sealed class SubmissionNotifier
{
    private const string NotifyAddress = "adamheeg@outlook.com";

    private readonly IConfiguration _config;
    private readonly ILogger<SubmissionNotifier> _logger;

    public SubmissionNotifier(IConfiguration config, ILogger<SubmissionNotifier> logger)
    {
        _config = config;
        _logger = logger;
    }

    public Task NotifyReferralAsync(ReferralSubmission s, string leadId, string page)
    {
        var body = new StringBuilder();
        body.AppendLine("A client referral was submitted on DebtHelper.");
        body.AppendLine($"Page: {page}");
        body.AppendLine();
        body.AppendLine($"Attorney: {s.AttyName}");
        body.AppendLine($"Firm: {s.Firm}");
        body.AppendLine($"Attorney email: {s.AttyEmail}");
        body.AppendLine($"Attorney phone: {s.AttyPhone}");
        body.AppendLine();
        body.AppendLine($"Client: {s.ClientName}");
        body.AppendLine($"Client phone: {s.ClientPhone}");
        body.AppendLine($"Client email: {s.ClientEmail}");
        body.AppendLine($"Client state: {s.ClientState}");
        body.AppendLine($"Need: {s.Need}");
        body.AppendLine($"Consent: {(s.Consent ? "Yes" : "No")}");
        body.AppendLine();
        body.AppendLine("Notes:");
        body.AppendLine(s.Notes);
        body.AppendLine();
        body.AppendLine($"Lead ID: {leadId}");

        return SendAsync(Subject("DebtHelper referral", page), body.ToString());
    }

    public Task NotifyPartnerAsync(PartnerSubmission s, string leadId, string page)
    {
        var body = new StringBuilder();
        body.AppendLine("A partner request was submitted on DebtHelper.");
        body.AppendLine($"Page: {page}");
        body.AppendLine();
        body.AppendLine($"Firm: {s.Firm}");
        body.AppendLine($"Contact: {s.Contact}");
        body.AppendLine($"Email: {s.Email}");
        body.AppendLine($"Phone: {s.Phone}");
        body.AppendLine($"State: {s.State}");
        body.AppendLine($"Volume: {s.Volume}");
        body.AppendLine($"Interest: {string.Join(", ", s.Interest ?? Array.Empty<string>())}");
        body.AppendLine();
        body.AppendLine("Notes:");
        body.AppendLine(s.Notes);
        body.AppendLine();
        body.AppendLine($"Lead ID: {leadId}");

        return SendAsync(Subject("DebtHelper partner request", page), body.ToString());
    }

    // Contact forms (UBD, MarahMutual) are not stored anywhere; this email is the only record.
    public Task NotifyContactAsync(ContactSubmission s, string page)
    {
        var body = new StringBuilder();
        body.AppendLine($"A {s.Form} form was submitted.");
        body.AppendLine($"Page: {page}");
        body.AppendLine();
        body.AppendLine($"Name: {s.Name}");
        body.AppendLine($"Email: {s.Email}");
        body.AppendLine($"Phone: {s.Phone}");
        if (!string.IsNullOrWhiteSpace(s.Role))
            body.AppendLine($"Role: {s.Role}");
        if (!string.IsNullOrWhiteSpace(s.Interest))
            body.AppendLine($"Interest: {s.Interest}");
        body.AppendLine();
        body.AppendLine("Message:");
        body.AppendLine(s.Message);

        return SendAsync(Subject(s.Form ?? "Contact", page), body.ToString());
    }

    // e.g. "heegar.com form: UBD contact (/UBD/credit.html)". Uses just the path of the page URL when it has one.
    private static string Subject(string formName, string page)
    {
        var pagePath = page;
        if (Uri.TryCreate(page, UriKind.Absolute, out var uri))
            pagePath = uri.AbsolutePath;

        return $"heegar.com form: {formName} ({pagePath})";
    }

    private async Task SendAsync(string subject, string body)
    {
        var host = _config["Smtp:Host"];
        if (string.IsNullOrWhiteSpace(host))
        {
            _logger.LogInformation("SMTP is not configured; skipped notification \"{Subject}\".", subject);
            return;
        }

        var port = _config.GetValue("Smtp:Port", 587);
        var userName = _config["Smtp:UserName"] ?? "";
        var password = _config["Smtp:Password"] ?? "";
        var from = _config["Smtp:From"];
        if (string.IsNullOrWhiteSpace(from))
            from = userName;

        using var message = new MailMessage(from, NotifyAddress, subject, body);
        using var client = new SmtpClient(host, port)
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(userName, password),
        };

        try
        {
            await client.SendMailAsync(message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send notification \"{Subject}\".", subject);
        }
    }
}
