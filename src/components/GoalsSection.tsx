import { useState } from "react";
import { Target, Plus, Trophy, Flame, CheckCircle2, Clock, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useGoals } from "@/hooks/useGoals";
// Note: achievements hook not available in fresh schema yet
// import { useAchievements } from "@/hooks/useFinancialData";

// Import Goal type from hook to avoid conflicts
type Goal = {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  goal_type: string;
  target_amount: number;
  current_amount: number;
  target_date?: string;
  difficulty_level: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

interface Achievement {
  id: string;
  title: string;
  description: string;
  achievement_type: string;
  earned_at: string;
  metadata: Record<string, any>;
}

const GoalCard = ({ goal }: { goal: Goal }) => {
  const progress = (goal.current_amount / goal.target_amount) * 100;
  const remaining = goal.target_amount - goal.current_amount;
  const daysLeft = goal.target_date ? Math.ceil((new Date(goal.target_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 0;
  
  const getGoalIcon = (type: string) => {
    switch (type) {
      case "savings": return "🛡️";
      case "investment": return "📈";
      case "net_worth": return "💰";
      default: return "🎯";
    }
  };

  return (
    <div className="card-coral p-6 animate-slide-up">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-2xl">
            {getGoalIcon(goal.goal_type)}
          </div>
          <div>
            <h3 className="font-semibold">{goal.title}</h3>
            <p className="text-sm text-muted-foreground">{goal.description}</p>
          </div>
        </div>
        <Badge className="bg-primary text-primary-foreground">
          {goal.difficulty_level}
        </Badge>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-2xl font-bold gradient-text">
            ${goal.current_amount.toLocaleString()}
          </span>
          <span className="text-muted-foreground">
            of ${goal.target_amount.toLocaleString()}
          </span>
        </div>

        <Progress value={progress} className="h-3" />
        
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            ${remaining.toLocaleString()} to go
          </span>
          <span className="text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {daysLeft} days left
          </span>
        </div>

        <div className="flex gap-2 pt-2">
          <Button variant="coral" size="sm" className="flex-1">
            <Plus className="w-4 h-4 mr-1" />
            Add Money
          </Button>
          <Button variant="outline" size="sm">
            Edit
          </Button>
        </div>
      </div>
    </div>
  );
};

const AchievementsBadge = () => {
  // Note: achievements disabled for fresh schema
  const achievements: any[] = [];

  return (
    <div className="card-coral p-6 animate-slide-up">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 bg-gradient-primary rounded-xl flex items-center justify-center animate-glow">
          <Trophy className="w-6 h-6 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-semibold">Achievements</h3>
          <p className="text-muted-foreground">{achievements.length} unlocked</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {achievements.length > 0 ? achievements.slice(0, 4).map((achievement) => (
          <div key={achievement.id} className="p-3 rounded-lg border-2 border-primary bg-primary/5">
            <div className="text-center">
              <div className="text-2xl mb-1">🏆</div>
              <p className="text-xs font-medium text-foreground">{achievement.title}</p>
              <p className="text-xs text-muted-foreground">{new Date(achievement.earned_at).toLocaleDateString()}</p>
            </div>
          </div>
        )) : (
          <div className="col-span-2 text-center py-4">
            <p className="text-sm text-muted-foreground">No achievements yet!</p>
          </div>
        )}
      </div>
    </div>
  );
};

const QuickStats = ({ goals }: { goals: Goal[] }) => {
  const totalGoals = goals.length;
  const completedGoals = goals.filter(g => g.current_amount >= g.target_amount).length;
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target_amount, 0);
  const totalSaved = goals.reduce((sum, goal) => sum + goal.current_amount, 0);
  const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  return (
    <div className="card-coral p-6 animate-slide-up">
      <h3 className="text-xl font-semibold mb-4">Your Progress</h3>
      
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium">Overall Progress</span>
          <span className="text-sm text-muted-foreground">{overallProgress.toFixed(0)}%</span>
        </div>
        <Progress value={overallProgress} className="h-3" />
        
        <div className="grid grid-cols-2 gap-4 pt-4">
          <div className="text-center">
            <div className="text-2xl font-bold gradient-text">{completedGoals}</div>
            <div className="text-xs text-muted-foreground">Completed Goals</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold gradient-text">{totalGoals}</div>
            <div className="text-xs text-muted-foreground">Total Goals</div>
          </div>
        </div>

        <div className="pt-4 border-t border-border/50">
          <div className="flex justify-between text-sm">
            <span>Total Saved:</span>
            <span className="font-semibold">${totalSaved.toLocaleString()}</span>
          </div>
          <div className="pt-4 border-t border-border/50">
            <span>Total Target:</span>
            <span className="font-semibold">${totalTarget.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export function GoalsSection() {
  const [filter, setFilter] = useState("all");
  const { goals, loading } = useGoals();

  const filteredGoals = filter === "all" 
    ? goals 
    : goals.filter((goal: Goal) => goal.goal_type === filter);

  if (loading) {
    return <div className="text-center py-12">Loading goals...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Financial Goals 🎯</h1>
          <p className="text-muted-foreground">Track your progress and stay motivated</p>
        </div>
        
        <Button variant="coral" className="w-fit">
          <Plus className="w-4 h-4 mr-2" />
          New Goal
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["all", "savings", "investment", "net_worth"].map((category) => (
          <Button
            key={category}
            variant={filter === category ? "coral" : "outline"}
            size="sm"
            onClick={() => setFilter(category)}
            className="capitalize"
          >
            {category === "all" ? "All Goals" : category.replace("_", " ")}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {filteredGoals.map((goal: Goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
          
          {filteredGoals.length === 0 && (
            <div className="card-coral p-8 text-center">
              <div className="w-16 h-16 mx-auto bg-muted rounded-full flex items-center justify-center mb-4">
                <Target className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">No goals found</h3>
              <p className="text-muted-foreground mb-4">Create your first financial goal!</p>
              <Button variant="coral">
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Goal
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <QuickStats goals={goals} />
          <AchievementsBadge />
        </div>
      </div>
    </div>
  );
}