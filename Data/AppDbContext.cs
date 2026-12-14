using ASPDOTNET.Models;
using Microsoft.EntityFrameworkCore;

namespace ASPDOTNET.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        public DbSet<AppUser> AppUsers => Set<AppUser>();

        public DbSet<HomeContent> HomeContents => Set<HomeContent>();

        public DbSet<Reminder> Reminders => Set<Reminder>();

        public DbSet<ReminderCategory> ReminderCategories => Set<ReminderCategory>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<AppUser>(e =>
            {
                e.Property(u => u.CreatedAt)
                    .HasDefaultValueSql("CURRENT_TIMESTAMP");

                e.HasIndex(u => new { u.Email, u.Role })
                    .IsUnique();
            });

            modelBuilder.Entity<HomeContent>(e =>
            {
                e.Property(h => h.CreatedAt)
                    .HasDefaultValueSql("CURRENT_TIMESTAMP");

                e.Property(h => h.Layout)
                    .HasDefaultValue("Left");

                e.Property(h => h.IsPublished)
                    .HasDefaultValue(false);

                e.HasIndex(h => new { h.Layout, h.DisplayOrder });
            });

            modelBuilder.Entity<Reminder>(e =>
            {
                e.Property(r => r.CreatedAt)
                    .HasDefaultValueSql("CURRENT_TIMESTAMP");

                e.HasIndex(r => r.EventAt);
            });

            modelBuilder.Entity<ReminderCategory>(e =>
            {
                e.HasIndex(c => c.Name).IsUnique();
            });
        }
    }
}