Add-Type -AssemblyName System.Data.SQLite
$dbPath = "c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\local_dev.db"
$connection = New-Object System.Data.SQLite.SQLiteConnection("Data Source=$dbPath")
$connection.Open()
$command = $connection.CreateCommand()
$command.CommandText = "UPDATE users SET organization_id = NULL WHERE email = 'admin@miims.ai'"
$rowsAffected = $command.ExecuteNonQuery()
Write-Host "Lignes mises à jour : $rowsAffected"
$command2 = $connection.CreateCommand()
$command2.CommandText = "SELECT id, email, role, organization_id FROM users WHERE email = 'admin@miims.ai'"
$reader = $command2.ExecuteReader()
while ($reader.Read()) {
    Write-Host "ID: $($reader[0]) | Email: $($reader[1]) | Role: $($reader[2]) | OrgID: $($reader[3])"
}
$connection.Close()