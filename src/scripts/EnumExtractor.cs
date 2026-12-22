#pragma warning disable

using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization.Metadata;

string? referencesDir = Environment.GetEnvironmentVariable("SL_REFERENCES");
if (string.IsNullOrEmpty(referencesDir))
	return;

string dllPath = Path.Combine(referencesDir, "Assembly-CSharp.dll");
if (!File.Exists(dllPath))
	return;

string outputDir = "./output";
Directory.CreateDirectory(outputDir);

JsonSerializerOptions options = new()
{
    WriteIndented = true,
    TypeInfoResolver = new DefaultJsonTypeInfoResolver()
};

foreach (Type type in Assembly.LoadFrom(dllPath).GetExportedTypes())
{
    if (!type.IsEnum)
		continue;

    Type underlyingType = Enum.GetUnderlyingType(type);
    
	string[] names = Enum.GetNames(type);
    Array values = Enum.GetValues(type);
    
    Dictionary<string, object> keyValuePairs = new(names.Length);

    for (int i = 0; i < names.Length; i++)
    {
        object value = Convert.ChangeType(values.GetValue(i)!, underlyingType);
        keyValuePairs.Add(names[i], value);
    }

    var array = keyValuePairs.Select(kvp => new 
    { 
        name = kvp.Key, 
        value = kvp.Value 
    });

    string filePath = Path.Combine(outputDir, $"{type.FullName}.json");
    File.WriteAllText(filePath, JsonSerializer.Serialize(array, options));
}