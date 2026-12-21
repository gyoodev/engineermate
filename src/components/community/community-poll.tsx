'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { BarChart3, CheckCircle2, Loader2, Users } from 'lucide-react';
import { useUser, useFirestore } from '@/firebase';
import { doc, runTransaction } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

export interface PollData {
  question: string;
  options: string[];
  votes?: Record<string, number>; // optionIndex -> count
  voters?: Record<string, number>; // userId -> selectedOptionIndex
  totalVotes?: number;
}

interface CommunityPollProps {
  threadId: string;
  poll: PollData;
  className?: string;
}

export function CommunityPoll({ threadId, poll, className }: CommunityPollProps) {
  const ui = useUiText();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('community');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const voters = poll.voters || {};
  const userVotedOption = user ? voters[user.uid] : undefined;
  const hasVoted = userVotedOption !== undefined;

  const totalVotes = poll.totalVotes || Object.values(voters).length || 0;

  const handleVote = async () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: t('toast.authRequired') || 'Authentication Required',
        description: t('poll.loginPrompt') || 'Please log in to participate in community technical polls.',
      });
      return;
    }
    if (selectedOption === null || !firestore) return;

    setIsSubmitting(true);
    const threadRef = doc(firestore, 'community_threads', threadId);

    try {
      await runTransaction(firestore, async (transaction) => {
        const threadDoc = await transaction.get(threadRef);
        if (!threadDoc.exists()) throw new Error(ui('Thread not found'));

        const currentPoll = threadDoc.data()?.poll || poll;
        const currentVoters = currentPoll.voters || {};

        if (currentVoters[user.uid] !== undefined) {
          throw new Error(ui('You have already voted on this poll.'));
        }

        const newVoters = { ...currentVoters, [user.uid]: selectedOption };
        const currentVotes = currentPoll.votes || {};
        const newCount = (currentVotes[String(selectedOption)] || 0) + 1;
        const newVotes = { ...currentVotes, [String(selectedOption)]: newCount };
        const newTotal = (currentPoll.totalVotes || 0) + 1;

        transaction.update(threadRef, {
          poll: {
            ...currentPoll,
            voters: newVoters,
            votes: newVotes,
            totalVotes: newTotal,
          },
        });
      });

      toast({
        title: t('poll.voteRecorded') || 'Vote Cast Successfully',
        description: t('poll.voteRecordedDesc') || 'Thank you for contributing your engineering perspective.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: ui("Could Not Record Vote"),
        description: error.message || ui("An error occurred while saving your vote."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className={cn("glass-card card-top-accent border border-primary/40 shadow-md my-4", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm sm:text-base font-semibold flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <span>{poll.question}</span>
          </CardTitle>
          <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
            <Users className="w-3.5 h-3.5" /> {totalVotes} {t('poll.votesCount') || 'votes'}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5">
        {poll.options.map((option, idx) => {
          const voteCount = poll.votes?.[String(idx)] || 0;
          const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isUserChoice = userVotedOption === idx;
          const isSelected = selectedOption === idx;

          return (
            <div
              key={idx}
              onClick={() => !hasVoted && setSelectedOption(idx)}
              className={cn(
                "p-3 rounded-xl border transition-all relative overflow-hidden",
                !hasVoted && "cursor-pointer hover:border-primary/60 hover:bg-primary/5",
                isSelected && !hasVoted && "border-primary bg-primary/10",
                hasVoted && "cursor-default",
                isUserChoice && "border-primary/80 bg-primary/10 font-semibold"
              )}
            >
              {/* Background fill percentage for voted state */}
              {hasVoted && (
                <div
                  className="absolute inset-0 bg-primary/15 transition-all duration-700 pointer-events-none rounded-xl"
                  style={{ width: `${percentage}%` }}
                />
              )}

              <div className="relative flex items-center justify-between text-xs sm:text-sm z-10">
                <div className="flex items-center gap-2">
                  {!hasVoted && (
                    <div
                      className={cn(
                        "w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0",
                        isSelected ? "border-primary bg-primary text-white" : "border-muted-foreground/40"
                      )}
                    >
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  )}
                  {isUserChoice && (
                    <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                  )}
                  <span>{option}</span>
                </div>

                {hasVoted && (
                  <span className="font-mono text-xs font-semibold text-foreground/80 pl-2">
                    {percentage}% <span className="text-[10px] text-muted-foreground font-normal">({voteCount})</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>

      {!hasVoted && (
        <CardFooter className="pt-0 flex justify-between items-center text-xs text-muted-foreground">
          <span>{t('poll.selectToVote') || 'Select an option to submit your response'}</span>
          <Button
            size="sm"
            onClick={handleVote}
            disabled={selectedOption === null || isSubmitting}
            className="font-semibold text-xs h-8"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> {t('poll.submitting') || 'Voting...'}
              </>
            ) : (
              t('poll.submitVote') || 'Submit Vote'
            )}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
