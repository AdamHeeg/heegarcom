namespace heegarcom.Client.Projects;

public sealed class DndCharacterGenerator : IProjectSource
{
    public int Order => 95;

    public ProjectItem Card => new()
    {
        Title = "D&D Character Generator",
        Summary = "Roll a complete 5th edition D&amp;D character sheet in one click — race, class, stats, spells, "
            + "and background, filled onto a printable sheet. Built on Levi Blodgett's open-source generator.",
        Tags = new[] { "JavaScript", "Game", "Static Site" },
        Kind = "Demo",
        Url = "/cb",
    };
}
