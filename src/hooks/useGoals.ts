import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/hooks/use-toast";

interface Goal {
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
}

export function useGoals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchGoals = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setGoals(data || []);
    } catch (err: any) {
      setError(err.message);
      toast({
        variant: "destructive",
        title: "Error loading goals",
        description: err.message
      });
    } finally {
      setLoading(false);
    }
  };

  const addGoal = async (goal: Omit<Goal, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('goals')
        .insert([{ ...goal, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      
      setGoals(prev => [data, ...prev]);
      toast({
        title: "Goal created",
        description: "Your new goal has been added successfully."
      });
      
      return data;
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error creating goal",
        description: err.message
      });
      throw err;
    }
  };

  const updateGoal = async (id: string, updates: Partial<Goal>) => {
    try {
      const { data, error } = await supabase
        .from('goals')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user?.id)
        .select()
        .single();

      if (error) throw error;

      setGoals(prev => prev.map(g => g.id === id ? data : g));
      toast({
        title: "Goal updated",
        description: "Your goal has been updated successfully."
      });

      return data;
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error updating goal",
        description: err.message
      });
      throw err;
    }
  };

  const deleteGoal = async (id: string) => {
    try {
      const { error } = await supabase
        .from('goals')
        .update({ is_active: false })
        .eq('id', id)
        .eq('user_id', user?.id);

      if (error) throw error;

      setGoals(prev => prev.filter(g => g.id !== id));
      toast({
        title: "Goal removed",
        description: "Your goal has been removed."
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error removing goal",
        description: err.message
      });
      throw err;
    }
  };

  useEffect(() => {
    fetchGoals();
  }, [user]);

  const getGoalProgress = (goal: Goal) => {
    return (goal.current_amount / goal.target_amount) * 100;
  };

  const getCompletedGoals = () => {
    return goals.filter(goal => goal.current_amount >= goal.target_amount);
  };

  return {
    goals,
    loading,
    error,
    addGoal,
    updateGoal,
    deleteGoal,
    refetch: fetchGoals,
    getGoalProgress,
    getCompletedGoals
  };
}