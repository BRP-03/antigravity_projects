import { Database } from './db.js';
import { showToast } from './components/Toast.js';

class Store {
  constructor() {
    this.state = {
      phones: [],
      selectedPhoneIds: [], 
      theme: 'light', // 'light' | 'dark'
      isLoading: true
    };
    this.listeners = [];
  }

  async init() {
    this.state.phones = await Database.fetchPhones();
    // Default select first two phones if available
    if (this.state.phones.length >= 2) {
      this.state.selectedPhoneIds = [this.state.phones[0].id, this.state.phones[1].id];
    }
    this.state.isLoading = false;
    this.notify();
  }

  // Subscribe to state changes
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Notify all listeners
  notify() {
    this.listeners.forEach(listener => listener(this.state));
  }

  // Get current state
  getState() {
    return this.state;
  }

  // Selectors
  getSelectedPhones() {
    return this.state.selectedPhoneIds
      .map(id => this.state.phones.find(p => p.id === id))
      .filter(Boolean); // Filter out any undefined just in case
  }
  
  getUnselectedPhones() {
    return this.state.phones.filter(p => !this.state.selectedPhoneIds.includes(p.id));
  }

  // Actions
  addPhoneToCompare(phoneId) {
    if (this.state.selectedPhoneIds.length >= 5) {
      showToast("You can only compare a maximum of 5 mobiles at a time.", "error");
      return;
    }
    if (!this.state.selectedPhoneIds.includes(phoneId)) {
      this.state.selectedPhoneIds.push(phoneId);
      showToast("Phone added to comparison!", "success");
      this.notify();
    }
  }

  removePhoneFromCompare(phoneId) {
    if (this.state.selectedPhoneIds.length > 2) {
      this.state.selectedPhoneIds = this.state.selectedPhoneIds.filter(id => id !== phoneId);
      this.notify();
    } else {
      showToast("You must compare at least 2 phones.", "error");
    }
  }

  addReview(phoneId, reviewData) {
    const phone = this.state.phones.find(p => p.id === phoneId);
    if (phone) {
      const newReview = {
        id: Date.now(),
        ...reviewData,
        date: new Date().toISOString(),
        phoneId,
        likes: 0,
        userLiked: false
      };
      phone.reviews.unshift(newReview);
      this.notify();
      Database.savePhones(this.state.phones);
    }
  }

  likeReview(phoneId, reviewId) {
    const phone = this.state.phones.find(p => p.id === phoneId);
    if (phone) {
      const review = phone.reviews.find(r => r.id === reviewId);
      if (review) {
        if (review.userLiked) {
          review.likes -= 1;
          review.userLiked = false;
        } else {
          review.likes += 1;
          review.userLiked = true;
        }
        this.notify();
        Database.savePhones(this.state.phones);
      }
    }
  }

  addRating(phoneId, ratingValue) {
    const phone = this.state.phones.find(p => p.id === phoneId);
    if (phone) {
      const currentTotal = phone.averageRating * phone.totalRatings;
      phone.totalRatings += 1;
      phone.averageRating = Number(((currentTotal + ratingValue) / phone.totalRatings).toFixed(1));
      this.notify();
      Database.savePhones(this.state.phones);
    }
  }

  toggleTheme() {
    this.state.theme = this.state.theme === 'light' ? 'dark' : 'light';
    this.notify();
  }
}

export const store = new Store();
