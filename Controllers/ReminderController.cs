using ASPDOTNET.Data;
using ASPDOTNET.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace ASPDOTNET.Controllers
{
    // Add / edit / delete of Home reminders. Only an Admin may change them;
    // everyone who is signed in can see them on the Home page.
    [Authorize(Roles = Roles.Admin)]
    [AutoValidateAntiforgeryToken]
    public class ReminderController : Controller
    {
        private readonly AppDbContext _context;

        public ReminderController(AppDbContext context)
        {
            _context = context;
        }

        [HttpPost]
        public async Task<IActionResult> Save(
            int? id,
            string? title,
            string? details,
            string? imageUrl,
            string? category,
            string? eventAtUtc)
        {
            title = (title ?? "").Trim();

            if (title.Length == 0)
                return Json(new { ok = false, message = "Title is required." });

            if (title.Length > 150)
                return Json(new { ok = false, message = "Title is too long (maximum 150 characters)." });

            if (!DateTime.TryParse(
                    eventAtUtc,
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal,
                    out DateTime eventAt))
                return Json(new { ok = false, message = "Choose the event date and time." });

            eventAt = DateTime.SpecifyKind(eventAt, DateTimeKind.Utc);

            imageUrl = (imageUrl ?? "").Trim();

            if (imageUrl.Length > 0 &&
                (imageUrl.Length > 500 ||
                 !Uri.TryCreate(imageUrl, UriKind.Absolute, out var uri) ||
                 (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)))
                return Json(new { ok = false, message = "Image address must start with http:// or https://" });

            category = (category ?? "").Trim();

            if (category.Length > 60)
                category = category.Substring(0, 60);

            details = (details ?? "").Trim();

            if (details.Length > 4000)
                details = details.Substring(0, 4000);

            Reminder reminder;

            if (id.HasValue && id.Value > 0)
            {
                var existing = await _context.Reminders.FirstOrDefaultAsync(r => r.Id == id.Value);

                if (existing == null)
                    return Json(new { ok = false, message = "This reminder no longer exists." });

                reminder = existing;
            }
            else
            {
                reminder = new Reminder();
                _context.Reminders.Add(reminder);
            }

            reminder.Title = title;
            reminder.Details = details.Length == 0 ? null : details;
            reminder.ImageUrl = imageUrl.Length == 0 ? null : imageUrl;
            reminder.Category = category.Length == 0 ? null : category;
            reminder.EventAt = eventAt;

            await _context.SaveChangesAsync();

            return Json(new { ok = true });
        }

        [HttpPost]
        public async Task<IActionResult> Delete(int id)
        {
            var reminder = await _context.Reminders.FirstOrDefaultAsync(r => r.Id == id);

            if (reminder == null)
                return Json(new { ok = false, message = "This reminder no longer exists." });

            _context.Reminders.Remove(reminder);
            await _context.SaveChangesAsync();

            return Json(new { ok = true });
        }

        [HttpPost]
        public async Task<IActionResult> DeleteMany([FromForm] List<int> ids)
        {
            if (ids == null || ids.Count == 0)
                return Json(new { ok = false, message = "Select at least one reminder." });

            var reminders = await _context.Reminders
                .Where(r => ids.Contains(r.Id))
                .ToListAsync();

            if (reminders.Count == 0)
                return Json(new { ok = false, message = "The selected reminders no longer exist." });

            _context.Reminders.RemoveRange(reminders);
            await _context.SaveChangesAsync();

            return Json(new { ok = true, deleted = reminders.Count });
        }

        [HttpPost]
        public async Task<IActionResult> AddCategory(string? name)
        {
            name = (name ?? "").Trim();

            if (name.Length == 0)
                return Json(new { ok = false, message = "Category name is required." });

            if (name.Length > 60)
                return Json(new { ok = false, message = "Category name is too long (maximum 60 characters)." });

            bool exists = await _context.ReminderCategories
                .AnyAsync(c => c.Name.ToLower() == name.ToLower());

            if (exists)
                return Json(new { ok = false, message = "This category already exists." });

            _context.ReminderCategories.Add(new ReminderCategory { Name = name });
            await _context.SaveChangesAsync();

            return Json(new { ok = true });
        }
    }
}