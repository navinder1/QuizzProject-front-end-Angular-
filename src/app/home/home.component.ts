import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { interval, Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

interface Quiz {
  id: number;
  topic: string;
  level: string;
  question: string;
  options: string[];
  correctAnswer: string;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class HomeComponent implements OnInit {
  quizList: Quiz[] = [];
  selectedAnswers: { [key: number]: string } = {};
  selectedLevel: string = '';
  selectedTopic: string = '';
  selectedCount: number = 5;
  score: number = 0;
  quizCompleted = false;

  timeLeft = 0; // seconds
  timerDisplay: string = '';
  timerSubscription!: Subscription;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {}

  fetchFilteredQuiz(): void {
    if (!this.selectedLevel || !this.selectedTopic || !this.selectedCount) {
      alert('Please select level, topic, and count!');
      return;
    }

    this.resetQuiz();

    const url = `http://localhost:8080/api/quiz/level/${this.selectedLevel}/topic/${this.selectedTopic}/count/${this.selectedCount}`;

    this.http.get<Quiz[]>(url).subscribe({
      next: (data) => {
        console.log('API Response:', data);
        this.quizList = data;
        if (this.quizList.length === 0) {
          alert('No quizzes found for selected filters.');
          return;
        }
        this.quizCompleted = false;
        this.selectedAnswers = {};
        this.startTimer();
      },
      error: (err) => console.error('Error fetching quiz:', err)
    });
  }

  selectAnswer(questionId: number, answer: string): void {
    this.selectedAnswers[questionId] = answer;
  }

  submitQuiz(): void {
    if (Object.keys(this.selectedAnswers).length !== this.quizList.length) {
      //('Please answer all questions before submitting!');
      return;
    }

    let score = 0;
    for (const question of this.quizList) {
      if (this.selectedAnswers[question.id] === question.correctAnswer) {
        score++;
      }
    }
    this.score = score;
    this.quizCompleted = true;
    this.stopTimer();
  }

  resetQuiz(): void {
    this.quizList = [];
    this.selectedAnswers = {};
    this.score = 0;
    this.quizCompleted = false;
    this.timeLeft = 0;
    this.timerDisplay = '';
    this.stopTimer();
  }

  startTimer(): void {
    this.timeLeft = 30 * this.quizList.length;
    this.updateDisplay();
    this.timerSubscription = interval(1000).subscribe(() => {
      this.timeLeft--;
      this.updateDisplay();
      if (this.timeLeft <= 0) {
        this.submitQuiz();
    
      }
    });
  }

  updateDisplay(): void {
    const mins = Math.floor(this.timeLeft / 60).toString().padStart(2, '0');
    const secs = (this.timeLeft % 60).toString().padStart(2, '0');
    this.timerDisplay = `${mins}:${secs}`;
  }

  stopTimer(): void {
    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
    }
  }
}
