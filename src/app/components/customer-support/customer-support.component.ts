import { Component, OnInit, AfterViewChecked, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface ChatMessage {
  sender: 'agent' | 'user';
  text: string;
}

interface AiMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface OrderIssue {
  icon: string;
  title: string;
  description: string;
  tag: string;
  prompt: string;
}

interface Faq {
  question: string;
  answer: string;
}

@Component({
  selector: 'app-customer-support',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customer-support.component.html',
  styleUrl: './customer-support.component.css'
})
export class CustomerSupportComponent implements OnInit, AfterViewChecked {

  @ViewChild('liveChatBody') liveChatBody!: ElementRef;
  @ViewChild('aiChatBody') aiChatBody!: ElementRef;

  // ── State ────────────────────────────────────────
  searchQuery = '';
  openFaqIndex: number | null = null;

  showLiveChat = false;
  liveChatOnline = true;
  liveMessage = '';
  agentTyping = false;
  liveChatMessages: ChatMessage[] = [];

  showAiChat = false;
  aiInputMessage = '';
  aiTyping = false;
  aiMessages: AiMessage[] = [];
  aiConversationHistory: { role: string; content: string }[] = [];

  // ── Quick question suggestions ───────────────────
  aiQuickQuestions = [
    'Track my order',
    'How do I return a product?',
    'When will I get my refund?',
    'Change my delivery address',
    'Cancel my order'
  ];

  // ── Order Issues ─────────────────────────────────
  orderIssues: OrderIssue[] = [
    {
      icon: '📦',
      title: 'Track My Order',
      description: 'Check the live status and estimated delivery of your order.',
      tag: 'Track now',
      prompt: 'I want to track my order. Can you help me?'
    },
    {
      icon: '↩️',
      title: 'Return a Product',
      description: 'Initiate a return request for items within the return window.',
      tag: 'Start return',
      prompt: 'I want to return a product. What is the return process?'
    },
    {
      icon: '💸',
      title: 'Refund Status',
      description: 'Check the status of your refund or report a missing refund.',
      tag: 'Check refund',
      prompt: 'I want to check my refund status. Where is my refund?'
    },
    {
      icon: '❌',
      title: 'Cancel Order',
      description: 'Cancel an order that hasn\'t been shipped yet.',
      tag: 'Cancel order',
      prompt: 'I want to cancel my order. How can I do that?'
    },
    {
      icon: '🔄',
      title: 'Exchange / Replace',
      description: 'Request an exchange or replacement for a damaged or wrong item.',
      tag: 'Get exchange',
      prompt: 'I received a wrong or damaged item. I want an exchange or replacement.'
    },
    {
      icon: '🏷️',
      title: 'Wrong Item Received',
      description: 'Report if you received an incorrect item in your delivery.',
      tag: 'Report issue',
      prompt: 'I received the wrong item in my order. What should I do?'
    },
    {
      icon: '💳',
      title: 'Payment Issue',
      description: 'Resolve payment failures, double charges, or billing queries.',
      tag: 'Fix payment',
      prompt: 'I have a payment issue with my order. Can you help me resolve it?'
    },
    {
      icon: '📍',
      title: 'Update Delivery Address',
      description: 'Change or update your delivery address before dispatch.',
      tag: 'Update address',
      prompt: 'I need to update my delivery address. How can I do that?'
    }
  ];

  // ── FAQs ─────────────────────────────────────────
  faqs: Faq[] = [
    {
      question: 'How long does delivery take?',
      answer: 'Standard delivery takes 3–7 business days. Express delivery (1–2 days) is available at checkout for most locations. You will receive a tracking link via SMS/email once your order is dispatched.'
    },
    {
      question: 'What is the return policy?',
      answer: 'We accept returns within 7 days of delivery for most products. Items must be unused, in original packaging. To initiate a return, contact us at support@jugzu.com or call 800-972-7256.'
    },
    {
      question: 'How do I track my order?',
      answer: 'Once your order is shipped, you\'ll receive a tracking link via email and SMS. You can also log in to your account and go to "My Orders" to track in real-time.'
    },
    {
      question: 'When will I receive my refund?',
      answer: 'Refunds are processed within 5–7 business days after we receive the returned item. The amount will be credited to your original payment method. UPI/wallet refunds may arrive sooner.'
    },
    {
      question: 'Can I cancel my order?',
      answer: 'You can cancel your order before it is shipped. Once the order is out for delivery, cancellation is not possible. Please contact us immediately at 800-972-7256 to request a cancellation.'
    },
    {
      question: 'What if I received a damaged or wrong item?',
      answer: 'We\'re very sorry about that! Please reach out within 48 hours of delivery with a photo of the item. We\'ll arrange a replacement or full refund at no extra cost to you.'
    },
    {
      question: 'How do I contact Jugzu support?',
      answer: 'You can reach us via phone at 800-972-7256, WhatsApp on the same number, email at support@jugzu.com, or use our Live Chat and AI Assistant available on this page.'
    },
    {
      question: 'Are my payment details safe?',
      answer: 'Absolutely. All payments are processed through PCI-DSS compliant gateways with end-to-end encryption. We never store your card details on our servers.'
    }
  ];

  filteredFaqs: Faq[] = [];

  // ── Lifecycle ─────────────────────────────────────
  ngOnInit(): void {
    this.filteredFaqs = [...this.faqs];
    this.initLiveChat();
    this.initAiChat();
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom('live');
    this.scrollToBottom('ai');
  }

  private scrollToBottom(type: 'live' | 'ai'): void {
    try {
      if (type === 'live' && this.liveChatBody) {
        this.liveChatBody.nativeElement.scrollTop = this.liveChatBody.nativeElement.scrollHeight;
      }
      if (type === 'ai' && this.aiChatBody) {
        this.aiChatBody.nativeElement.scrollTop = this.aiChatBody.nativeElement.scrollHeight;
      }
    } catch {}
  }

  // ── Search ────────────────────────────────────────
  onSearch(): void {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) {
      this.filteredFaqs = [...this.faqs];
      return;
    }
    this.filteredFaqs = this.faqs.filter(f =>
      f.question.toLowerCase().includes(q) ||
      f.answer.toLowerCase().includes(q)
    );
  }

  // ── FAQ ───────────────────────────────────────────
  toggleFaq(index: number): void {
    this.openFaqIndex = this.openFaqIndex === index ? null : index;
  }

  // ── Order Issues ──────────────────────────────────
  selectOrderIssue(issue: OrderIssue): void {
    this.showAiChat = true;
    this.showLiveChat = false;
    setTimeout(() => this.sendAiMessage(issue.prompt), 200);
  }

  // ── Live Chat ─────────────────────────────────────
  initLiveChat(): void {
    this.liveChatMessages = [
      {
        sender: 'agent',
        text: '👋 Hi! Welcome to <strong>Jugzu Support</strong>. How can I help you today?'
      }
    ];
  }

  toggleLiveChat(): void {
    this.showLiveChat = !this.showLiveChat;
    if (this.showLiveChat) this.showAiChat = false;
  }

  sendLiveMessage(): void {
    const text = this.liveMessage.trim();
    if (!text) return;

    this.liveChatMessages.push({ sender: 'user', text });
    this.liveMessage = '';
    this.agentTyping = true;

    setTimeout(() => {
      this.agentTyping = false;
      this.liveChatMessages.push({
        sender: 'agent',
        text: `Thanks for reaching out! Our agent will respond to your query — "<em>${text}</em>" — shortly. For urgent help, call us at <strong>800-972-7256</strong>.`
      });
    }, 2200);
  }

  // ── AI Chat ───────────────────────────────────────
  initAiChat(): void {
    this.aiMessages = [
      {
        role: 'assistant',
        text: '👋 Hi! I\'m <strong>Jugzu AI Assistant</strong>. I can help you with orders, returns, refunds, payments, and more. What can I do for you today?'
      }
    ];
    this.aiConversationHistory = [];
  }

  toggleAiChat(): void {
    this.showAiChat = !this.showAiChat;
    if (this.showAiChat) this.showLiveChat = false;
  }

  async sendAiMessage(text?: string): Promise<void> {
    const message = (text ?? this.aiInputMessage).trim();
    if (!message || this.aiTyping) return;

    this.aiMessages.push({ role: 'user', text: message });
    this.aiInputMessage = '';
    this.aiTyping = true;

    this.aiConversationHistory.push({ role: 'user', content: message });

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          system: `You are a helpful and friendly customer support AI assistant for Jugzu, an e-commerce platform.
You help customers with:
- Order tracking and delivery queries
- Returns and exchange requests (7-day return policy)
- Refund status (5–7 business days after item received)
- Order cancellations (only before dispatch)
- Payment issues and billing queries
- Wrong or damaged item complaints
- Delivery address changes

Contact details to always share when relevant:
- Phone/WhatsApp: 800-972-7256
- Email: support@jugzu.com

Keep responses concise, warm, and helpful. Use simple formatting. Never fabricate order details.
If you cannot resolve the issue, suggest the customer call 800-972-7256 or email support@jugzu.com.`,
          messages: this.aiConversationHistory
        })
      });

      const data = await response.json();
      const replyText = data?.content?.[0]?.text ?? 'Sorry, I could not get a response. Please try again or contact us at support@jugzu.com.';

      this.aiConversationHistory.push({ role: 'assistant', content: replyText });
      this.aiMessages.push({ role: 'assistant', text: replyText.replace(/\n/g, '<br>') });

    } catch (err) {
      this.aiMessages.push({
        role: 'assistant',
        text: '⚠️ I\'m having trouble connecting right now. Please call us at <strong>800-972-7256</strong> or email <strong>support@jugzu.com</strong> for immediate help.'
      });
    }

    this.aiTyping = false;
  }
}