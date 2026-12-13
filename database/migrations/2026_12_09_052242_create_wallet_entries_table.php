<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('wallet_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('wallet_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('type');
            $table->unsignedBigInteger('amount_baisa');
            $table->bigInteger('effect_baisa');
            $table->bigInteger('balance_after_baisa');
            $table->unsignedBigInteger('maksab_order_id')->nullable();
            $table->string('order_status')->nullable();
            $table->unsignedBigInteger('deliveryman_id')->nullable();
            $table->string('deliveryman_name')->nullable();
            $table->string('shop_name')->nullable();
            $table->unsignedBigInteger('customer_delivery_fee_baisa')->nullable();
            $table->text('note')->nullable();
            $table->foreignId('reverses_entry_id')->nullable()->constrained('wallet_entries')->restrictOnDelete();
            $table->timestamps();

            $table->index(['wallet_id', 'created_at']);
            $table->index(['maksab_order_id', 'type']);
            $table->index('deliveryman_id');
            $table->unique('reverses_entry_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('wallet_entries');
    }
};
