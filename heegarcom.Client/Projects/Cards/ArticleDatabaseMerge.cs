namespace heegarcom.Client.Projects;

public sealed class ArticleDatabaseMerge : IProjectSource
{
    public int Order => 110;

    public ProjectItem Card => new()
    {
        Title = "Moving a Provider's Data Between Live Databases",
        Summary = "The rules that make moving patients and records between production databases routine, and where AI "
            + "helps without taking over.",
        Tags = new[] { "Writing", "SQL Server", "Data Migration" },
        Kind = "Article",
        Url = "/writing/moving-data-between-live-databases",
        LinkText = "Read",
    };
}
