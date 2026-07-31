# Chess Review Web Application
A Chess review application that allows you to check and learn from your games at chess.com
## Motivation
This project was created as a learning experience. I wanted to learn more about the .NET ecosystem and React while building something that I could use every day as I continue learning chess.
## Features
- Fetching user games directly from chess.com
- Engine (Stockfish) evaluation to find the best moves
- Move-by-move accuracy calculation and centipawns difference
- Responsive UI
- Discord bot (That is still work in progress but it is functional)
## Technologies used
- **Frontend:** React, Tailwind CSS
- **Backend:** .NET (C#), ASP.NET Core Web API
- **External Services/Tools:** chess.com API, Stockfish Engine
## 
![PreviewPicture01](Preview/Pic02.png)
![PreviewPicture02](Preview/Pic01.png)
![PreviewPicture03](Preview/Pic00.png)
![PreviewPicture04](Preview/Pic03.png)
## Getting Started
To get a local copy up and running, follow these steps.
### Prerequisites
Before you begin, ensure you have met the following requirements:
* **Node.js** (v18 or higher) and **npm** installed.
* **.NET 8 SDK** (or higher) installed.
* **SQL Server** (LocalDB is fine).
* **Stockfish Engine** downloaded on your machine.
* ### Installation & Configuration

1. **Clone the repository**
   ```sh
   git clone https://github.com/HubertCitko/ChessReviewApp.git
   cd ChessReviewApp
    ```
2. **Setup the Frontend**
    ```sh
   cd chessreviewapp.client
   npm install
   npm run dev
    ```
3. **Configure the Backend**
  - Navigate to the server directory.
  - Open `appsettings.json`
  - Update the `StockfishPath` to point to your downloaded Stockfish executable.
  - Update the `DbConnectionString` to match your local SQL Server.
  - Also you can change the Stockfish Depth if you wish, the higher it is the longer you will need to wait for your result.
    
    ```json
      "ChessSettings": {
      "StockfishPath": "YOUR PATH HERE",
      "DefaultDepth": 14,
      "AccuracyPenaltyFactor": 16
      },
      "DbConnectionString": "Server=(localdb)\\mssqllocaldb;Database=ChessAppDb;Trusted_Connection=True;MultipleActiveResultSets=true"
    ```
    
4. **Apply Database Migrations**
   
   ```sh
     cd ChessReviewApp.Server
     dotnet ef database update
   ```
6. **Run the Backend**
   
   ```sh
    dotnet run --launch-profile "https"
   ```
   
   
