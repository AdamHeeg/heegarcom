namespace heegarcom.Client.Projects;

public sealed class ArticleAiDocumentation : IProjectSource
{
    public int Order => 120;

    public ProjectItem Card => new()
    {
        Title = "Putting AI Into Clinical Documentation",
        Summary = "Lessons from four versions of AI documentation in a live EMR: AI drafts, the clinician decides, and "
            + "the output lands in the chart's own fields.",
        Tags = new[] { "Writing", "AI", "Healthcare" },
        Kind = "Article",
        Url = "/writing/ai-in-clinical-documentation",
        LinkText = "Read",
    };
}
