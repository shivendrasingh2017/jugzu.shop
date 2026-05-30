import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../services/review.service';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { ImageUrlService } from '../../services/image-url.service';
import { Review, User } from '../../models/product.model';

@Component({
  selector: 'app-review',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './review.component.html',
  styleUrls: ['./review.component.css']
})
export class ReviewComponent implements OnInit {
  @Input() productId: string = '';
  
  reviews: Review[]  = [];
  currentUser: User | null = null;
  showReviewForm = false;
  uploadingFiles = false;
  userHasPurchased = false;
  userHasReviewed = false;
  loadingPurchaseStatus = true;

  newReview = {
    rating: 5,
    title: '',
    comment: '',
    images: [] as string[],
    videos: [] as string[]
  };

  selectedFiles: File[] = [];
  filePreviewUrls: string[] = [];

  constructor(
    private reviewService: ReviewService,
    private authService: AuthService,
    private orderService: OrderService,
    private imageUrlService: ImageUrlService
  ) {}

  ngOnInit(): void {
    this.loadReviews();
    this.authService.getCurrentUser().subscribe(user => {
      this.currentUser = user;
      if (user && this.productId) {
        this.checkPurchaseStatus();
      }
    });
  }

  checkPurchaseStatus(): void {
    this.loadingPurchaseStatus = true;
    this.orderService.checkUserPurchasedProduct(this.productId).subscribe(
      response => {
        this.userHasPurchased = response.purchased;
        this.checkIfUserReviewed();
        this.loadingPurchaseStatus = false;
      },
      error => {
        console.error('Error checking purchase status:', error);
        this.userHasPurchased = false;
        this.loadingPurchaseStatus = false;
      }
    );
  }

  checkIfUserReviewed(): void {
    if (!this.currentUser || !this.productId) return;
    
    const userReview = this.reviews.find(
      review => review.userId === this.currentUser!.id && review.productId === this.productId
    );
    
    this.userHasReviewed = !!userReview;
  }

  loadReviews(): void {
    if (this.productId) {
      this.reviewService.getReviewsByProduct(this.productId).subscribe(
        reviews => {
          this.reviews = reviews;
          this.checkIfUserReviewed();
        },
        error => {
          console.error('Error loading reviews:', error);
        }
      );
    }
  }

  onFilesSelected(event: any): void {
    const files: FileList = event.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        this.selectedFiles.push(file);
        
        // Create preview URL
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.filePreviewUrls.push(e.target.result);
        };
        reader.readAsDataURL(file);
      }
    }
  }

  removeFile(index: number): void {
    this.selectedFiles.splice(index, 1);
    this.filePreviewUrls.splice(index, 1);
  }

  submitReview(): void {
    if (!this.currentUser) {
      alert('Please login to submit a review');
      return;
    }

    if (!this.userHasPurchased) {
      alert('You must purchase this product before leaving a review');
      return;
    }

    if (this.userHasReviewed) {
      alert('You have already reviewed this product');
      return;
    }

    if (!this.newReview.title.trim() || this.newReview.rating === 0) {
      alert('Please provide a title and rating');
      return;
    }

    this.uploadingFiles = true;

    let uploadPromise = Promise.resolve<string[]>([]);

    if (this.selectedFiles.length > 0) {
      uploadPromise = new Promise((resolve, reject) => {
        this.reviewService.uploadFiles(this.selectedFiles).subscribe(
          response => {
            resolve(response.fileUrls);
          },
          error => {
            console.error('Error uploading files:', error);
            reject(error);
          }
        );
      });
    }

    uploadPromise.then(fileUrls => {
      const review: Partial<Review> = {
        productId: this.productId,
        userId: this.currentUser!.id,
        userName: this.currentUser!.name,
        userAvatar: this.currentUser!.avatar,
        rating: this.newReview.rating,
        title: this.newReview.title,
        comment: this.newReview.comment,
        images: fileUrls.filter(url => /\.(jpg|jpeg|png|gif|webp)$/i.test(url)),
        videos: fileUrls.filter(url => /\.(mp4|webm|quicktime)$/i.test(url)),
        helpful: 0,
        verified: this.userHasPurchased
      };

      this.reviewService.createReview(review).subscribe(
        () => {
          alert('Review submitted successfully!');
          this.resetReviewForm();
          this.loadReviews();
          this.uploadingFiles = false;
        },
        error => {
          console.error('Error submitting review:', error);
          alert('Error submitting review: ' + error.message);
          this.uploadingFiles = false;
        }
      );
    }).catch(error => {
      console.error('Upload error:', error);
      this.uploadingFiles = false;
    });
  }

  resetReviewForm(): void {
    this.newReview = {
      rating: 5,
      title: '',
      comment: '',
      images: [],
      videos: []
    };
    this.selectedFiles = [];
    this.filePreviewUrls = [];
    this.showReviewForm = false;
  }

 getImageUrl(imagePath: string | undefined | null): string {
  if (!imagePath) return 'assets/images/default-avatar.png';
  return this.imageUrlService.getImageUrl(imagePath);
}

  isImage(url: string): boolean {
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(url);
  }

  isVideo(url: string): boolean {
    return /\.(mp4|webm|quicktime)$/i.test(url);
  }

  getStarArray(rating: number): number[] {
    return Array(5).fill(0).map((_, i) => i + 1);
  }

  toggleReviewForm(): void {
    if (!this.currentUser) {
      alert('Please login to submit a review');
      return;
    }
    if (!this.userHasPurchased) {
      alert('You must purchase this product before leaving a review');
      return;
    }
    if (this.userHasReviewed) {
      alert('You have already reviewed this product');
      return;
    }
    this.showReviewForm = !this.showReviewForm;
  }
}
