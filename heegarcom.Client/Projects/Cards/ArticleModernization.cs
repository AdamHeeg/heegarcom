namespace heegarcom.Client.Projects;

public sealed class ArticleModernization : IProjectSource
{
    public int Order => 100;

    public ProjectItem Card => new()
    {
        Title = "Modernizing a Live Platform Without a Rewrite",
        Summary = "How a healthcare platform moved from .NET 2 to .NET 10 one piece at a time: build beside the old, "
            + "finish every port, and never break a client you can't update.",
        Tags = new[] { "Writing", "Modernization", "Architecture" },
        Kind = "Article",
        Url = "/writing/modernizing-without-a-rewrite",
        LinkText = "Read",
    };
}
